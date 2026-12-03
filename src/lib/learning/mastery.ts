import type { MasteryLevel } from "@/lib/db/schema";

/**
 * Mastery distinguishes *seeing* → *understanding* → *answering correctly* →
 * *remembering over time*. A topic is never "mastered" from a single correct answer:
 * it requires successful recall separated by days, with high FSRS stability.
 */

export interface TopicEvidence {
  seenCount: number; // impressions of any post in the topic
  attemptCount: number;
  correctCount: number;
  recentAccuracy: number; // exponentially weighted, 0..1
  distinctCorrectPosts: number; // different questions answered correctly
  delayedRecalls: number; // correct reviews with ≥ 2 days since the previous review
  maxRecallGapDays: number; // longest gap (days) bridged by a correct recall
  successfulReviewDays: number; // distinct days with a correct review
  meanRetrievability: number | null; // across reviewed cards in the topic
  meanStabilityDays: number | null;
}

export const LEVEL_ORDER: MasteryLevel[] = ["new", "seen", "learning", "understood", "retained", "mastered"];

export const LEVEL_LABELS: Record<MasteryLevel, string> = {
  new: "Not started",
  seen: "Seen",
  learning: "Learning",
  understood: "Understood",
  retained: "Retained",
  mastered: "Mastered",
};

export const LEVEL_DESCRIPTIONS: Record<MasteryLevel, string> = {
  new: "You haven't seen this topic yet.",
  seen: "You've seen content but haven't tested yourself.",
  learning: "You're answering questions — accuracy is still building.",
  understood: "You answer different questions correctly right after learning.",
  retained: "You still recall it days later.",
  mastered: "Long-term memory: strong recall across multiple days and weeks.",
};

/** 0..1 score used by the recommender and progress rings. */
export const LEVEL_SCORE: Record<MasteryLevel, number> = {
  new: 0,
  seen: 0.1,
  learning: 0.3,
  understood: 0.55,
  retained: 0.8,
  mastered: 1,
};

export function computeLevel(e: TopicEvidence): MasteryLevel {
  if (e.attemptCount === 0) return e.seenCount > 0 ? "seen" : "new";
  const r = e.meanRetrievability ?? 0;
  const s = e.meanStabilityDays ?? 0;
  const understood = e.correctCount >= 3 && e.distinctCorrectPosts >= 2 && e.recentAccuracy >= 0.7;
  if (!understood) return "learning";
  // Retained: correct recall after ≥ 2-day gaps on at least two occasions/days.
  const retained = e.delayedRecalls >= 2 && e.successfulReviewDays >= 2 && r >= 0.8;
  if (!retained) return "understood";
  // Mastered: long-term memory — high stability, recall across a week+ gap, many days, broad coverage.
  const mastered =
    s >= 30 &&
    e.maxRecallGapDays >= 7 &&
    e.successfulReviewDays >= 4 &&
    e.distinctCorrectPosts >= 3 &&
    e.recentAccuracy >= 0.85 &&
    r >= 0.85;
  return mastered ? "mastered" : "retained";
}

/** Exponentially weighted moving accuracy (recent answers count more). */
export function updateRecentAccuracy(prev: number, attempts: number, score: number): number {
  if (attempts <= 1) return score;
  const alpha = Math.max(0.2, 1 / Math.min(attempts, 8));
  return prev * (1 - alpha) + score * alpha;
}
