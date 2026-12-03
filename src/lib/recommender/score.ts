import { QUESTION_TYPES, type PostType } from "@/lib/posts/schema";
import { LEVEL_SCORE } from "@/lib/learning/mastery";
import { expectedCorrect, DEFAULT_ABILITY } from "@/lib/learning/elo";
import type { MasteryLevel } from "@/lib/db/schema";
import type { FeedReason } from "@/lib/posts/view-types";

/**
 * Learning-first ranking.
 *
 * Every candidate gets a score built from interpretable components. The objective is
 * retention and exam readiness, not watch time:
 *   due reviews  · weak topics  · exam proximity  · desirable difficulty
 *   novelty (teach before testing) · small engagement & social signals · exploration.
 */

export interface Candidate {
  id: string;
  type: PostType;
  topicId: string | null;
  topicName: string | null;
  courseId: string;
  courseName: string;
  authorId: string;
  authorUsername: string;
  difficulty: number;
  itemRating: number;
  likeCount: number;
  createdAt: number;
}

export interface TopicState {
  level: MasteryLevel;
  ability: number;
  attemptCount: number;
  correctCount: number;
  recentAccuracy: number;
  overconfidentErrors: number;
}

export interface CardInfo {
  due: number;
  retrievability: number; // now
  lastReview: number;
  reps: number;
  lapses: number;
}

export interface ExamInfo {
  id: string;
  name: string;
  courseId: string;
  topicIds: string[]; // empty = whole course
  daysUntil: number;
  difficulty: "easier" | "balanced" | "harder";
}

export interface ScoringContext {
  now: number;
  topics: Map<string, TopicState>;
  cards: Map<string, CardInfo>;
  impressions: Map<string, { count: number; lastAt: number }>;
  skips: Map<string, number>;
  exams: ExamInfo[];
  following: Set<string>;
  userId: string;
  typeAffinity: Map<string, number>; // 0..1
  savedTopics: Set<string>;
  rng: () => number;
}

export interface Scored {
  c: Candidate;
  score: number;
  reason: FeedReason | null;
  isDue: boolean;
  components: Record<string, number>;
}

export type ExamPhase = "learn" | "practice" | "review";
export function examPhase(daysUntil: number): ExamPhase {
  return daysUntil <= 3 ? "review" : daysUntil <= 14 ? "practice" : "learn";
}

function examUrgency(d: number): number {
  if (d <= 1) return 1.8;
  if (d <= 3) return 1.5;
  if (d <= 7) return 1.1;
  if (d <= 14) return 0.8;
  if (d <= 30) return 0.45;
  return 0.2;
}

const ago = (ms: number) => {
  const d = Math.round(ms / 86_400_000);
  if (d >= 1) return `${d} day${d === 1 ? "" : "s"} ago`;
  const h = Math.round(ms / 3_600_000);
  return h >= 1 ? `${h}h ago` : "recently";
};

export function scoreCandidate(c: Candidate, ctx: ScoringContext): Scored {
  const comp: Record<string, number> = {};
  const add = (k: string, v: number) => (comp[k] = (comp[k] ?? 0) + v);
  const isQ = QUESTION_TYPES.includes(c.type);
  const t = c.topicId ? ctx.topics.get(c.topicId) : undefined;
  const m = LEVEL_SCORE[t?.level ?? "new"];
  const card = ctx.cards.get(c.id);
  const imp = ctx.impressions.get(c.id);
  const reasons: { w: number; r: FeedReason }[] = [];
  const topicLabel = c.topicName ?? c.courseName;
  let isDue = false;

  // --- Exam proximity -------------------------------------------------------
  const exam = ctx.exams
    .filter((e) => e.courseId === c.courseId && (e.topicIds.length === 0 || (c.topicId && e.topicIds.includes(c.topicId))))
    .sort((a, b) => a.daysUntil - b.daysUntil)[0];
  let targetP = 0.75;
  if (exam) {
    const u = examUrgency(exam.daysUntil);
    add("exam", u);
    const phase = examPhase(exam.daysUntil);
    if (phase === "review") {
      if (card || isQ || ["equation", "flashcard", "mistake"].includes(c.type)) add("examPhase", 0.5);
    } else if (phase === "practice") {
      if (isQ) add("examPhase", 0.4);
    } else if (!isQ && m < 0.3) {
      add("examPhase", 0.3);
    }
    if (exam.difficulty === "harder") targetP = 0.65;
    if (exam.difficulty === "easier") targetP = 0.85;
    const days = Math.max(0, Math.ceil(exam.daysUntil));
    reasons.push({
      w: u + 0.2,
      r: { kind: "exam", label: `${exam.name} ${days === 0 ? "is today" : `in ${days} day${days === 1 ? "" : "s"}`}` },
    });
  }

  // --- Spaced repetition ------------------------------------------------------
  if (card && card.reps > 0) {
    const R = card.retrievability;
    if (card.due <= ctx.now) {
      isDue = true;
      const v = 1.4 + (1 - R) * 2.2;
      add("review", v);
      reasons.push(
        R < 0.75
          ? { w: v + 0.5, r: { kind: "forgetting", label: `You're likely forgetting this · ${Math.round(R * 100)}% recall` } }
          : { w: v, r: { kind: "review", label: `Review due · last seen ${ago(ctx.now - card.lastReview)}` } },
      );
    } else if (R > 0.9) {
      add("notDue", -1.6);
    } else {
      add("notDue", -0.6);
    }
  } else if (isQ) {
    add("novelty", 0.4);
    if (m < 0.1) add("scaffold", -0.45); // teach first, test after
  }

  if (!isQ) {
    const seen = imp?.count ?? 0;
    if (seen === 0) {
      add("novelty", 0.6);
      if (m < 0.3) add("scaffold", 0.45);
      if (m >= 0.8) add("mastered", -0.7);
      reasons.push({ w: 0.6, r: { kind: "new", label: `New in ${c.courseName}${c.topicName ? ` · ${c.topicName}` : ""}` } });
    } else {
      add("seen", -0.8 * Math.min(seen, 3));
      if (t && t.attemptCount >= 3 && t.recentAccuracy < 0.5) {
        add("reteach", 0.7);
        reasons.push({ w: 0.9, r: { kind: "weak", label: `Re-learn ${topicLabel} · you've been missing it` } });
      }
    }
  }

  // --- Weak topics --------------------------------------------------------------
  if (t && t.attemptCount >= 2) {
    const weakness = (1 - t.recentAccuracy) * (1 - m);
    add("weakness", weakness * 1.7);
    if (weakness > 0.25) {
      const missed = t.attemptCount - t.correctCount;
      reasons.push({
        w: weakness * 1.7 + 0.1,
        r: { kind: "weak", label: `Strengthen ${topicLabel} · missed ${missed} of ${t.attemptCount}` },
      });
    }
    if (t.overconfidentErrors > 0) {
      const v = Math.min(0.6, 0.15 * t.overconfidentErrors);
      add("misconception", v);
      if (v >= 0.3) reasons.push({ w: v + 0.4, r: { kind: "misconception", label: `You felt sure about ${topicLabel} but missed it` } });
    }
  }

  // --- Desirable difficulty (Elo) ---------------------------------------------
  if (isQ) {
    const p = expectedCorrect(t?.ability ?? DEFAULT_ABILITY, c.itemRating);
    add("difficulty", (1 - Math.abs(p - targetP) * 2.5) * 0.6);
    if (m >= 0.8 && c.difficulty <= 2) add("mastered", -1.1);
    if (m >= 0.55 && c.difficulty >= 4 && !card) {
      add("levelUp", 0.5);
      reasons.push({ w: 0.75, r: { kind: "level_up", label: `Level up: harder ${topicLabel} question` } });
    }
  }

  // --- Engagement & social (small weights by design) --------------------------
  add("affinity", 0.25 * (ctx.typeAffinity.get(c.type) ?? 0.5));
  if (c.topicId && ctx.savedTopics.has(c.topicId)) {
    add("interest", 0.15);
  }
  if (c.authorId !== ctx.userId && ctx.following.has(c.authorId)) {
    add("social", 0.3);
    reasons.push({ w: 0.35, r: { kind: "social", label: `From @${c.authorUsername}` } });
  }
  add("popularity", 0.05 * Math.log1p(c.likeCount));
  add("skips", -0.45 * (ctx.skips.get(c.id) ?? 0));

  // --- Exploration -------------------------------------------------------------
  add("explore", ctx.rng() * 0.35);

  const score = Object.values(comp).reduce((a, b) => a + b, 0);
  reasons.sort((a, b) => b.w - a.w);
  return { c, score, reason: reasons[0]?.r ?? { kind: "explore", label: "Something new to explore" }, isDue, components: comp };
}

/**
 * Greedy diversified selection:
 *  - interleave topics (no same topic twice in a row when alternatives exist)
 *  - vary formats (no format three times in a row)
 *  - guarantee a due review at least every 4th slot while reviews are pending
 */
const TEACHING = new Set(["concept", "equation", "mistake", "carousel", "reel", "diagram", "video"]);

/**
 * Greedy re-ranking for a healthy mix: interleave topics, vary formats, guarantee a review at
 * least every 4th slot — and in the mixed feed, avoid long runs of pure review so new learning
 * (teaching posts) keeps flowing even when many cards are due.
 */
export function diversify(scored: Scored[], limit: number, recentTopics: string[] = [], recentTypes: string[] = [], mix = true): Scored[] {
  const pool = [...scored].sort((a, b) => b.score - a.score);
  const picked: Scored[] = [];
  const lastTopics = [...recentTopics];
  const lastTypes = [...recentTypes];
  let sinceReview = 0;
  const topicPenalty = new Map<string, number>();

  // Hard rules (skipped only when nothing else is left): no topic twice in a row,
  // no format three times in a row.
  const breaksRule = (s: Scored) =>
    (!!s.c.topicId && s.c.topicId === lastTopics[lastTopics.length - 1]) ||
    (lastTypes.length >= 2 && lastTypes.slice(-2).every((t) => t === s.c.type));

  while (picked.length < limit && pool.length) {
    const wantReview = sinceReview >= 3 && pool.some((s) => s.isDue);
    const eligible = (s: Scored) => !wantReview || s.isDue;
    const strict = pool.some((s) => eligible(s) && !breaksRule(s));
    let bestIdx = -1;
    let bestVal = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (!eligible(s) || (strict && breaksRule(s))) continue;
      let v = s.score - (topicPenalty.get(s.c.topicId ?? "") ?? 0);
      if (s.c.topicId && s.c.topicId === lastTopics[lastTopics.length - 1]) v -= 1.2;
      if (mix && !wantReview) {
        const lastTwoDue = picked.length >= 2 && picked.slice(-2).every((p) => p.isDue);
        if (lastTwoDue && s.isDue) v -= 1.0;
        const lastThreeQuestions = lastTypes.length >= 3 && lastTypes.slice(-3).every((t) => !TEACHING.has(t));
        if (lastThreeQuestions && !TEACHING.has(s.c.type)) v -= 0.8;
      }
      if (lastTypes.length >= 2 && lastTypes.slice(-2).every((t) => t === s.c.type)) v -= 1.5;
      else if (s.c.type === lastTypes[lastTypes.length - 1]) v -= 0.35;
      if (v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
      if (i > 60 && bestIdx >= 0) break; // candidates are sorted; deep scan rarely changes the pick
    }
    if (bestIdx < 0) break;
    const [s] = pool.splice(bestIdx, 1);
    picked.push(s);
    sinceReview = s.isDue ? 0 : sinceReview + 1;
    if (s.c.topicId) {
      lastTopics.push(s.c.topicId);
      topicPenalty.set(s.c.topicId, (topicPenalty.get(s.c.topicId) ?? 0) + 0.3);
    }
    lastTypes.push(s.c.type);
  }
  return picked;
}

/** Deterministic PRNG so a feed page can be reproduced in tests. */
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
