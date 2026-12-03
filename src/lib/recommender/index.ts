import "server-only";
import { and, eq, gte, inArray, sql, desc, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { PostType } from "@/lib/posts/schema";
import { QUESTION_TYPES } from "@/lib/posts/schema";
import { loadPostViews, viewerGraph } from "@/lib/posts/view";
import type { FeedEntry, CheckpointVariant } from "@/lib/posts/view-types";
import { retrievability } from "@/lib/learning/srs";
import { dayKey } from "@/lib/gamification/xp";
import { effectiveStreak } from "@/lib/services/gamify";
import {
  scoreCandidate,
  diversify,
  mulberry32,
  type Candidate,
  type ScoringContext,
  type TopicState,
  type CardInfo,
  type ExamInfo,
} from "./score";

export interface FeedFilters {
  courseId?: string;
  topicId?: string;
  difficulty?: "easy" | "medium" | "hard";
  types?: PostType[];
  mode?: "mix" | "review" | "questions" | "learn";
}

export interface FeedRequest {
  userId: string;
  exclude: string[]; // posts already shown this session
  limit?: number;
  filters?: FeedFilters;
  recentTopics?: string[];
  recentTypes?: string[];
  session?: { startedAt: number; acknowledged: string[] };
  tzOffset?: number;
  seed?: number;
  now?: number;
}

const DIFFICULTY_RANGES = { easy: [1, 2], medium: [3, 3], hard: [4, 5] } as const;

/** Courses that feed this user: active enrollments + courses they own. */
export function userCourseIds(userId: string): string[] {
  const enrolled = db
    .select({ id: schema.enrollments.courseId })
    .from(schema.enrollments)
    .where(and(eq(schema.enrollments.userId, userId), eq(schema.enrollments.active, true)))
    .all()
    .map((r) => r.id);
  const owned = db
    .select({ id: schema.courses.id })
    .from(schema.courses)
    .where(eq(schema.courses.ownerId, userId))
    .all()
    .map((r) => r.id);
  return [...new Set([...enrolled, ...owned])];
}

export function upcomingExams(userId: string, now = Date.now()): ExamInfo[] {
  return db
    .select()
    .from(schema.exams)
    .where(and(eq(schema.exams.userId, userId), gte(schema.exams.examDate, now - 86_400_000)))
    .all()
    .map((e) => ({
      id: e.id,
      name: e.name,
      courseId: e.courseId,
      topicIds: e.topicIds,
      daysUntil: Math.max(0, (e.examDate - now) / 86_400_000),
      difficulty: e.difficulty,
    }));
}

export function buildScoringContext(userId: string, now: number, seed: number): ScoringContext {
  const topics = new Map<string, TopicState>(
    db
      .select()
      .from(schema.topicMastery)
      .where(eq(schema.topicMastery.userId, userId))
      .all()
      .map((t) => [
        t.topicId,
        {
          level: t.level,
          ability: t.ability,
          attemptCount: t.attemptCount,
          correctCount: t.correctCount,
          recentAccuracy: t.recentAccuracy,
          overconfidentErrors: t.overconfidentErrors,
        },
      ]),
  );
  const cards = new Map<string, CardInfo>(
    db
      .select()
      .from(schema.srsCards)
      .where(eq(schema.srsCards.userId, userId))
      .all()
      .filter((c) => c.reps > 0 && c.lastReview)
      .map((c) => [
        c.postId,
        { due: c.due, retrievability: retrievability(c, now), lastReview: c.lastReview!, reps: c.reps, lapses: c.lapses },
      ]),
  );
  const impressionRows = db
    .select({
      postId: schema.interactions.postId,
      kind: schema.interactions.kind,
      n: sql<number>`count(*)`,
      lastAt: sql<number>`max(${schema.interactions.createdAt})`,
    })
    .from(schema.interactions)
    .where(and(eq(schema.interactions.userId, userId), inArray(schema.interactions.kind, ["impression", "skip"])))
    .groupBy(schema.interactions.postId, schema.interactions.kind)
    .all();
  const impressions = new Map<string, { count: number; lastAt: number }>();
  const skips = new Map<string, number>();
  for (const r of impressionRows) {
    if (r.kind === "impression") impressions.set(r.postId, { count: r.n, lastAt: r.lastAt });
    else skips.set(r.postId, r.n);
  }

  // Format affinity: engagement rate per post type (likes + saves + answers) / impressions.
  const typeStats = db
    .select({
      type: schema.posts.type,
      imps: sql<number>`count(*)`,
    })
    .from(schema.interactions)
    .innerJoin(schema.posts, eq(schema.posts.id, schema.interactions.postId))
    .where(and(eq(schema.interactions.userId, userId), eq(schema.interactions.kind, "impression")))
    .groupBy(schema.posts.type)
    .all();
  const engaged = db
    .select({ type: schema.posts.type, n: sql<number>`count(*)` })
    .from(schema.saves)
    .innerJoin(schema.posts, eq(schema.posts.id, schema.saves.postId))
    .where(eq(schema.saves.userId, userId))
    .groupBy(schema.posts.type)
    .all();
  const likedTypes = db
    .select({ type: schema.posts.type, n: sql<number>`count(*)` })
    .from(schema.likes)
    .innerJoin(schema.posts, eq(schema.posts.id, schema.likes.postId))
    .where(eq(schema.likes.userId, userId))
    .groupBy(schema.posts.type)
    .all();
  const typeAffinity = new Map<string, number>();
  for (const ts of typeStats) {
    const e = (engaged.find((x) => x.type === ts.type)?.n ?? 0) + (likedTypes.find((x) => x.type === ts.type)?.n ?? 0);
    typeAffinity.set(ts.type, Math.min(1, (e + 1) / (ts.imps * 0.3 + 2)));
  }
  const savedTopics = new Set(
    db
      .select({ t: schema.posts.topicId })
      .from(schema.saves)
      .innerJoin(schema.posts, eq(schema.posts.id, schema.saves.postId))
      .where(eq(schema.saves.userId, userId))
      .all()
      .map((r) => r.t)
      .filter(Boolean) as string[],
  );
  const { following } = viewerGraph(userId);
  return {
    now,
    topics,
    cards,
    impressions,
    skips,
    exams: upcomingExams(userId, now),
    following,
    userId,
    typeAffinity,
    savedTopics,
    rng: mulberry32(seed),
  };
}

/** Loads every post this user may see in their feed (published, visible, in their courses). */
export function loadCandidates(userId: string, filters: FeedFilters = {}): Candidate[] {
  const courseIds = filters.courseId ? [filters.courseId] : userCourseIds(userId);
  if (!courseIds.length) return [];
  const { following, groups } = viewerGraph(userId);
  const p = schema.posts;
  const visibility = or(
    eq(p.authorId, userId),
    eq(p.visibility, "public"),
    following.size ? and(eq(p.visibility, "followers"), inArray(p.authorId, [...following])) : sql`0`,
    groups.size ? and(eq(p.visibility, "group"), inArray(p.groupId, [...groups])) : sql`0`,
  );
  const conds = [eq(p.status, "published"), inArray(p.courseId, courseIds), visibility];
  if (filters.topicId) conds.push(eq(p.topicId, filters.topicId));
  if (filters.difficulty) {
    const [lo, hi] = DIFFICULTY_RANGES[filters.difficulty];
    conds.push(and(gte(p.difficulty, lo), sql`${p.difficulty} <= ${hi}`)!);
  }
  if (filters.types?.length) conds.push(inArray(p.type, filters.types));
  if (filters.mode === "questions") conds.push(inArray(p.type, QUESTION_TYPES));
  if (filters.mode === "learn") conds.push(sql`${p.type} not in ('mcq','truefalse','fillblank','numeric','flashcard','challenge')`);

  return db
    .select({
      id: p.id,
      type: p.type,
      topicId: p.topicId,
      topicName: schema.topics.name,
      courseId: p.courseId,
      courseName: schema.courses.name,
      authorId: p.authorId,
      authorUsername: schema.users.username,
      difficulty: p.difficulty,
      itemRating: p.itemRating,
      likeCount: p.likeCount,
      createdAt: p.createdAt,
    })
    .from(p)
    .innerJoin(schema.courses, eq(schema.courses.id, p.courseId))
    .innerJoin(schema.users, eq(schema.users.id, p.authorId))
    .leftJoin(schema.topics, eq(schema.topics.id, p.topicId))
    .where(and(...conds))
    .orderBy(desc(p.createdAt))
    .limit(3000)
    .all() as Candidate[];
}

export function getFeedPage(req: FeedRequest): { entries: FeedEntry[]; exhausted: boolean; dueCount: number } {
  const now = req.now ?? Date.now();
  const limit = req.limit ?? 8;
  const seed = req.seed ?? Math.floor(Math.random() * 1e9);
  const ctx = buildScoringContext(req.userId, now, seed);
  const exclude = new Set(req.exclude);
  let candidates = loadCandidates(req.userId, req.filters).filter((c) => !exclude.has(c.id));

  // Don't re-show something seen in the last 20 minutes unless it's a due review.
  candidates = candidates.filter((c) => {
    const imp = ctx.impressions.get(c.id);
    const card = ctx.cards.get(c.id);
    if (card && card.due <= now) return true;
    return !imp || now - imp.lastAt > 20 * 60_000;
  });
  if (req.filters?.mode === "review") {
    candidates = candidates.filter((c) => {
      const card = ctx.cards.get(c.id);
      return card && card.due <= now;
    });
  }

  const scored = candidates.map((c) => scoreCandidate(c, ctx));
  const dueCount = scored.filter((s) => s.isDue).length;
  const mode = req.filters?.mode ?? "mix";
  const picked = diversify(scored, limit, req.recentTopics, req.recentTypes, mode === "mix" && !req.filters?.types?.length);
  const views = loadPostViews(
    picked.map((p) => p.c.id),
    req.userId,
    now,
  );
  const viewMap = new Map(views.map((v) => [v.id, v]));
  const entries: FeedEntry[] = picked
    .filter((p) => viewMap.has(p.c.id))
    .map((p) => ({ kind: "post" as const, post: viewMap.get(p.c.id)!, reason: p.reason, score: Math.round(p.score * 100) / 100 }));

  // ---- Healthy-session checkpoints ---------------------------------------------
  const checkpoints = sessionCheckpoints(req, now, dueCount, picked.length === 0 || picked.every((p) => p.score < 0));
  if (checkpoints.length) {
    const at = Math.min(entries.length, 1);
    entries.splice(at, 0, ...checkpoints);
  }
  return { entries, exhausted: candidates.length <= picked.length, dueCount };
}

function sessionCheckpoints(req: FeedRequest, now: number, dueCount: number, lowValue: boolean): FeedEntry[] {
  const out: FeedEntry[] = [];
  const ack = new Set(req.session?.acknowledged ?? []);
  const user = db.select().from(schema.users).where(eq(schema.users.id, req.userId)).get();
  if (!user) return out;
  const today = dayKey(now, req.tzOffset);
  const daily = db
    .select()
    .from(schema.dailyActivity)
    .where(and(eq(schema.dailyActivity.userId, req.userId), eq(schema.dailyActivity.day, today)))
    .get();
  const answered = daily?.answered ?? 0;
  const push = (variant: CheckpointVariant, data: Record<string, unknown>) =>
    out.push({ kind: "checkpoint", variant, data, id: `${variant}-${today}` });

  if (answered >= user.settings.dailyGoal && !ack.has("goal")) {
    push("goal", {
      answered,
      goal: user.settings.dailyGoal,
      correct: daily?.correct ?? 0,
      streak: effectiveStreak(user.streakCurrent, user.lastActiveDay, today),
      dueCount,
    });
  }
  const startedAt = req.session?.startedAt;
  if (
    user.settings.breakReminders &&
    startedAt &&
    now - startedAt >= user.settings.sessionMinutes * 60_000 &&
    !ack.has("break")
  ) {
    push("break", { minutes: Math.round((now - startedAt) / 60_000), breakMinutes: user.settings.breakMinutes });
  }
  if (lowValue && dueCount === 0 && !ack.has("caught_up")) {
    push("caught_up", { answered });
  }
  return out;
}
