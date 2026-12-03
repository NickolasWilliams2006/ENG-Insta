import { and, eq, sql, inArray, desc, gte } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Confidence, MasteryLevel, Post, SrsCard } from "@/lib/db/schema";
import { gradeFrom, gradeFromSelfRating, review, retrievability, intervalLabel, Rating } from "@/lib/learning/srs";
import { computeLevel, updateRecentAccuracy, LEVEL_ORDER } from "@/lib/learning/mastery";
import { DEFAULT_ABILITY, eloScore, updateElo } from "@/lib/learning/elo";
import { xpForAttempt, READ_XP, READ_XP_DAILY_CAP, MASTERY_BONUS, RETAINED_BONUS, dayKey } from "@/lib/gamification/xp";
import { awardBadge, awardXp, bumpDaily, checkDailyGoal, notify } from "./gamify";
import { QUESTION_TYPES, type PostType } from "@/lib/posts/schema";

export interface AttemptInput {
  userId: string;
  post: Post;
  correct: boolean;
  score?: number;
  confidence: Confidence | null;
  selfRating?: "again" | "hard" | "good" | "easy"; // flashcards / self-tests
  hintsUsed?: number;
  response?: unknown;
  timeMs?: number;
  context?: "feed" | "review" | "exam" | "challenge";
  tzOffset?: number;
  now?: number;
}

export interface AttemptResult {
  xp: number;
  xpReasons: string[];
  nextReviewIn: string;
  nextReviewAt: number;
  retrievabilityBefore: number | null;
  masteryLevel: MasteryLevel | null;
  levelUp: MasteryLevel | null;
  newBadges: string[];
  goal: { answered: number; goal: number; justMet: boolean; streak: number } | null;
  overconfident: boolean;
}

const DAY = 86_400_000;

export function recordAttempt(input: AttemptInput): AttemptResult {
  const now = input.now ?? Date.now();
  const nowDate = new Date(now);
  const { userId, post } = input;
  const hintsUsed = input.hintsUsed ?? 0;
  const isFlashcard = !!input.selfRating;
  const correct = isFlashcard ? input.selfRating !== "again" : input.correct;
  const score = input.score ?? (correct ? 1 : 0);
  const newBadges: string[] = [];

  return db.transaction(() => {
    // ---- 1. Spaced repetition (FSRS) ---------------------------------------
    const existing = db
      .select()
      .from(schema.srsCards)
      .where(and(eq(schema.srsCards.userId, userId), eq(schema.srsCards.postId, post.id)))
      .get();
    const grade = input.selfRating ? gradeFromSelfRating(input.selfRating) : gradeFrom(correct, input.confidence, hintsUsed);
    const wasDue = !!existing && existing.reps > 0 && existing.due <= now;
    const previouslyMissed = !!existing && existing.incorrectCount > 0;
    const outcome = review(existing, grade, nowDate);
    const c = outcome.card;
    const today = dayKey(now, input.tzOffset);
    const lastReviewDay = existing?.lastReview ? dayKey(existing.lastReview, input.tzOffset) : null;
    const successfulNewDay = grade > Rating.Again && lastReviewDay !== today;

    const cardValues = {
      userId,
      postId: post.id,
      topicId: post.topicId,
      courseId: post.courseId,
      due: c.due.getTime(),
      stability: c.stability,
      difficulty: c.difficulty,
      elapsedDays: c.elapsed_days,
      scheduledDays: c.scheduled_days,
      learningSteps: c.learning_steps,
      reps: c.reps,
      lapses: c.lapses,
      state: c.state,
      lastReview: now,
      correctCount: (existing?.correctCount ?? 0) + (correct ? 1 : 0),
      incorrectCount: (existing?.incorrectCount ?? 0) + (correct ? 0 : 1),
      reviewDays: (existing?.reviewDays ?? 0) + (successfulNewDay ? 1 : 0),
      lastConfidence: input.confidence,
    };
    db.insert(schema.srsCards)
      .values(cardValues)
      .onConflictDoUpdate({ target: [schema.srsCards.userId, schema.srsCards.postId], set: cardValues })
      .run();

    db.insert(schema.reviewLogs)
      .values({
        userId,
        postId: post.id,
        rating: grade,
        state: c.state,
        stability: c.stability,
        difficulty: c.difficulty,
        elapsedDays: outcome.elapsedDays,
        scheduledDays: c.scheduled_days,
        retrievability: outcome.retrievabilityBefore,
        correct,
        confidence: input.confidence,
        reviewedAt: now,
      })
      .run();

    db.insert(schema.attempts)
      .values({
        userId,
        postId: post.id,
        topicId: post.topicId,
        courseId: post.courseId,
        correct,
        score,
        confidence: input.confidence,
        rating: grade,
        hintsUsed,
        response: input.response ?? null,
        timeMs: input.timeMs ?? null,
        context: input.context ?? "feed",
        createdAt: now,
      })
      .run();

    // ---- 2. Adaptive difficulty (Elo) + topic mastery ------------------------
    let masteryLevel: MasteryLevel | null = null;
    let levelUp: MasteryLevel | null = null;
    const overconfident = !correct && input.confidence === "knew";
    if (post.topicId) {
      const tm = getOrCreateMastery(userId, post.topicId, post.courseId, now);
      const elo = updateElo(tm.ability, post.itemRating, eloScore(correct, input.confidence), tm.attemptCount);
      db.update(schema.posts).set({ itemRating: elo.itemRating }).where(eq(schema.posts.id, post.id)).run();
      const attemptCount = tm.attemptCount + 1;
      db.update(schema.topicMastery)
        .set({
          ability: elo.ability,
          attemptCount,
          correctCount: tm.correctCount + (correct ? 1 : 0),
          recentAccuracy: updateRecentAccuracy(tm.recentAccuracy, attemptCount, correct ? score : 0),
          overconfidentErrors: tm.overconfidentErrors + (overconfident ? 1 : 0),
          lastAttemptAt: now,
          lastSeenAt: now,
          seenCount: tm.seenCount + 1,
        })
        .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, post.topicId)))
        .run();
      const before = tm.level;
      masteryLevel = recomputeTopicMastery(userId, post.topicId, now);
      if (LEVEL_ORDER.indexOf(masteryLevel) > LEVEL_ORDER.indexOf(before)) {
        if (masteryLevel === "retained" || masteryLevel === "mastered") {
          levelUp = masteryLevel;
          awardXp(userId, masteryLevel === "mastered" ? MASTERY_BONUS : RETAINED_BONUS, `topic ${masteryLevel}`, {
            courseId: post.courseId,
            now,
            tzOffset: input.tzOffset,
          });
          const badge = masteryLevel === "mastered" ? "first_mastered" : "first_retained";
          if (awardBadge(userId, badge, now)) newBadges.push(badge);
          notify(userId, "mastery", { data: { topicId: post.topicId, level: masteryLevel }, now });
        }
      }
    }

    // ---- 3. XP, daily activity, streaks, badges -----------------------------
    const xp = xpForAttempt({
      correct,
      difficulty: post.difficulty,
      wasDue,
      elapsedDays: outcome.elapsedDays,
      previouslyMissed,
      isFlashcard,
      selfRating: input.selfRating,
    });
    awardXp(userId, xp.amount, xp.reasons[0] ?? "answer", { courseId: post.courseId, postId: post.id, now, tzOffset: input.tzOffset });
    bumpDaily(userId, { answered: 1, correct: correct ? 1 : 0, reviewed: wasDue ? 1 : 0 }, now, input.tzOffset);
    const goal = checkDailyGoal(userId, now, input.tzOffset);

    const tryBadge = (key: string) => {
      if (awardBadge(userId, key, now)) newBadges.push(key);
    };
    tryBadge("first_answer");
    if (correct && previouslyMissed && outcome.elapsedDays >= 1) tryBadge("comeback");
    if (correct && outcome.elapsedDays >= 14) tryBadge("long_recall");
    const recent = db
      .select({ correct: schema.attempts.correct })
      .from(schema.attempts)
      .where(eq(schema.attempts.userId, userId))
      .orderBy(desc(schema.attempts.id))
      .limit(10)
      .all();
    if (recent.length === 10 && recent.every((r) => r.correct)) tryBadge("combo_10");
    const knew = db
      .select({ n: sql<number>`count(*)`, ok: sql<number>`sum(${schema.attempts.correct})` })
      .from(schema.attempts)
      .where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.confidence, "knew")))
      .get();
    if (knew && knew.n >= 20 && knew.ok / knew.n >= 0.9) tryBadge("calibrated");
    const reviews = db
      .select({ n: sql<number>`count(*)` })
      .from(schema.reviewLogs)
      .where(eq(schema.reviewLogs.userId, userId))
      .get();
    if ((reviews?.n ?? 0) >= 100) tryBadge("reviewer_100");
    if (goal && goal.streak >= 3) {
      // streak badges are granted inside checkDailyGoal; surface them here too
      for (const k of ["streak_3", "streak_7", "streak_30"]) {
        const got = db
          .select()
          .from(schema.userBadges)
          .where(and(eq(schema.userBadges.userId, userId), eq(schema.userBadges.badge, k), eq(schema.userBadges.earnedAt, now)))
          .get();
        if (got) newBadges.push(k);
      }
    }

    return {
      xp: xp.amount,
      xpReasons: xp.reasons,
      nextReviewIn: intervalLabel(c.due.getTime() - now),
      nextReviewAt: c.due.getTime(),
      retrievabilityBefore: outcome.retrievabilityBefore,
      masteryLevel,
      levelUp,
      newBadges,
      goal: goal ? { answered: goal.answered, goal: goal.goal, justMet: goal.justMet, streak: goal.streak } : null,
      overconfident,
    };
  });
}

function getOrCreateMastery(userId: string, topicId: string, courseId: string, now: number) {
  const row = db
    .select()
    .from(schema.topicMastery)
    .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, topicId)))
    .get();
  if (row) return row;
  const values = {
    userId,
    topicId,
    courseId,
    ability: DEFAULT_ABILITY,
    level: "new" as MasteryLevel,
    updatedAt: now,
  };
  db.insert(schema.topicMastery).values(values).onConflictDoNothing().run();
  return db
    .select()
    .from(schema.topicMastery)
    .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, topicId)))
    .get()!;
}

/** Recomputes a topic's mastery level from attempts, review logs, and FSRS memory state. */
export function recomputeTopicMastery(userId: string, topicId: string, now = Date.now()): MasteryLevel {
  const tm = db
    .select()
    .from(schema.topicMastery)
    .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, topicId)))
    .get();
  if (!tm) return "new";
  const cards = db
    .select()
    .from(schema.srsCards)
    .where(and(eq(schema.srsCards.userId, userId), eq(schema.srsCards.topicId, topicId)))
    .all();
  const reviewed = cards.filter((c) => c.reps > 0 && c.lastReview);
  const rs = reviewed.map((c) => retrievability(c, now));
  const meanR = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
  const meanS = reviewed.length ? reviewed.reduce((a, c) => a + c.stability, 0) / reviewed.length : null;
  const postIds = cards.map((c) => c.postId);
  let delayedRecalls = 0;
  let reviewDays = 0;
  let maxGap = 0;
  if (postIds.length) {
    const logs = db
      .select({ elapsed: schema.reviewLogs.elapsedDays, correct: schema.reviewLogs.correct, at: schema.reviewLogs.reviewedAt })
      .from(schema.reviewLogs)
      .where(and(eq(schema.reviewLogs.userId, userId), inArray(schema.reviewLogs.postId, postIds)))
      .all();
    delayedRecalls = logs.filter((l) => l.correct && l.elapsed >= 2).length;
    reviewDays = new Set(logs.filter((l) => l.correct).map((l) => Math.floor(l.at / DAY))).size;
    maxGap = logs.filter((l) => l.correct).reduce((m, l) => Math.max(m, l.elapsed), 0);
  }
  const level = computeLevel({
    seenCount: tm.seenCount,
    attemptCount: tm.attemptCount,
    correctCount: tm.correctCount,
    recentAccuracy: tm.recentAccuracy,
    distinctCorrectPosts: cards.filter((c) => c.correctCount > 0).length,
    delayedRecalls,
    maxRecallGapDays: maxGap,
    successfulReviewDays: reviewDays,
    meanRetrievability: meanR,
    meanStabilityDays: meanS,
  });
  db.update(schema.topicMastery)
    .set({ level, retention: meanR, updatedAt: now })
    .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, topicId)))
    .run();
  return level;
}

/**
 * Records that a teaching post was viewed long enough to count as "seen".
 * Awards a tiny, capped amount of XP — reading is not the goal, recall is.
 */
export function recordSeen(userId: string, post: Post, dwellMs: number, tzOffset = 0, now = Date.now()) {
  if (!post.topicId) return;
  const tm = getOrCreateMastery(userId, post.topicId, post.courseId, now);
  db.update(schema.topicMastery)
    .set({ seenCount: tm.seenCount + 1, lastSeenAt: now, level: tm.level === "new" ? "seen" : tm.level })
    .where(and(eq(schema.topicMastery.userId, userId), eq(schema.topicMastery.topicId, post.topicId)))
    .run();
  bumpDaily(userId, { activeMs: Math.min(dwellMs, 120_000) }, now, tzOffset);
  if (dwellMs >= 6000 && !QUESTION_TYPES.includes(post.type as PostType)) {
    const startOfDay = new Date(dayKey(now, tzOffset) + "T00:00:00Z").getTime() + tzOffset * 60_000;
    const readXp = db
      .select({ s: sql<number>`coalesce(sum(${schema.xpEvents.amount}), 0)` })
      .from(schema.xpEvents)
      .where(and(eq(schema.xpEvents.userId, userId), eq(schema.xpEvents.reason, "reading"), gte(schema.xpEvents.createdAt, startOfDay)))
      .get();
    if ((readXp?.s ?? 0) < READ_XP_DAILY_CAP) {
      awardXp(userId, READ_XP, "reading", { courseId: post.courseId, postId: post.id, now, tzOffset });
    }
  }
}

export function cardState(card: SrsCard | undefined, now = Date.now()) {
  if (!card || card.reps === 0) return null;
  return {
    due: card.due,
    isDue: card.due <= now,
    retrievability: retrievability(card, now),
    stability: card.stability,
    reps: card.reps,
    lapses: card.lapses,
  };
}
