import { describe, expect, it } from "vitest";
import { Rating, gradeFrom, gradeFromSelfRating, review, retrievability } from "@/lib/learning/srs";
import { computeLevel, updateRecentAccuracy, type TopicEvidence } from "@/lib/learning/mastery";
import type { SrsCard } from "@/lib/db/schema";

describe("gradeFrom (answer + confidence → FSRS grade)", () => {
  it("treats any wrong answer as Again", () => {
    expect(gradeFrom(false, "knew")).toBe(Rating.Again);
  });
  it("uses confidence to separate real recall from guesses", () => {
    expect(gradeFrom(true, "knew")).toBe(Rating.Easy);
    expect(gradeFrom(true, "somewhat")).toBe(Rating.Good);
    expect(gradeFrom(true, "guessed")).toBe(Rating.Hard);
    expect(gradeFrom(true, "unknown")).toBe(Rating.Again);
    expect(gradeFrom(true, null)).toBe(Rating.Good);
  });
  it("caps the grade when hints were used", () => {
    expect(gradeFrom(true, "knew", 1)).toBe(Rating.Good);
    expect(gradeFrom(true, "knew", 2)).toBe(Rating.Hard);
  });
  it("maps flashcard self-ratings directly", () => {
    expect(gradeFromSelfRating("again")).toBe(Rating.Again);
    expect(gradeFromSelfRating("easy")).toBe(Rating.Easy);
  });
});

describe("FSRS review scheduling", () => {
  const now = new Date("2026-01-10T12:00:00Z");
  // Same field mapping the learning service uses when it stores a reviewed card.
  const asRow = (c: ReturnType<typeof review>["card"]): SrsCard =>
    ({
      userId: "u",
      postId: "p",
      due: c.due.getTime(),
      stability: c.stability,
      difficulty: c.difficulty,
      elapsedDays: c.elapsed_days,
      scheduledDays: c.scheduled_days,
      learningSteps: c.learning_steps,
      reps: c.reps,
      lapses: c.lapses,
      state: c.state,
      lastReview: c.last_review ? c.last_review.getTime() : null,
    }) as unknown as SrsCard;

  it("schedules a confident correct answer further out than a guessed one", () => {
    const easy = review(null, gradeFrom(true, "knew"), now);
    const hard = review(null, gradeFrom(true, "guessed"), now);
    expect(easy.card.due.getTime()).toBeGreaterThan(hard.card.due.getTime());
  });

  it("schedules a lapse sooner than a success on a mature card", () => {
    let card = review(null, Rating.Good, now).card;
    let t = now;
    for (let i = 0; i < 4; i++) {
      t = new Date(card.due.getTime() + 60_000);
      card = review(asRow(card), Rating.Good, t).card;
    }
    const later = new Date(card.due.getTime() + 60_000);
    const ok = review(asRow(card), Rating.Good, later).card;
    const lapse = review(asRow(card), Rating.Again, later).card;
    expect(lapse.due.getTime()).toBeLessThan(ok.due.getTime());
    expect(lapse.lapses).toBe(card.lapses + 1);
  });

  it("predicts recall that decays over time", () => {
    const card = review(null, Rating.Good, now).card;
    const row = asRow(card);
    const soon = retrievability(row, now.getTime() + 86_400_000);
    const late = retrievability(row, now.getTime() + 60 * 86_400_000);
    expect(soon).toBeGreaterThan(late);
    expect(soon).toBeLessThanOrEqual(1);
    expect(late).toBeGreaterThanOrEqual(0);
  });
});

describe("mastery levels: seeing ≠ understanding ≠ answering ≠ remembering", () => {
  const base: TopicEvidence = {
    seenCount: 0, attemptCount: 0, correctCount: 0, recentAccuracy: 0, distinctCorrectPosts: 0,
    delayedRecalls: 0, maxRecallGapDays: 0, successfulReviewDays: 0, meanRetrievability: null, meanStabilityDays: null,
  };

  it("never-seen and seen-only topics", () => {
    expect(computeLevel(base)).toBe("new");
    expect(computeLevel({ ...base, seenCount: 12 })).toBe("seen");
  });
  it("one correct answer is still only learning", () => {
    expect(computeLevel({ ...base, seenCount: 3, attemptCount: 1, correctCount: 1, recentAccuracy: 1, distinctCorrectPosts: 1 })).toBe("learning");
  });
  it("several different correct answers right after learning = understood, not retained", () => {
    expect(computeLevel({ ...base, attemptCount: 5, correctCount: 4, recentAccuracy: 0.8, distinctCorrectPosts: 3, meanRetrievability: 0.95 })).toBe("understood");
  });
  it("retained needs delayed recall across days", () => {
    const e = { ...base, attemptCount: 8, correctCount: 7, recentAccuracy: 0.85, distinctCorrectPosts: 3, delayedRecalls: 2, successfulReviewDays: 2, meanRetrievability: 0.9, meanStabilityDays: 8 };
    expect(computeLevel(e)).toBe("retained");
  });
  it("mastered needs long stability and a week+ recall gap", () => {
    const e = { ...base, attemptCount: 20, correctCount: 19, recentAccuracy: 0.9, distinctCorrectPosts: 5, delayedRecalls: 5, successfulReviewDays: 5, maxRecallGapDays: 10, meanRetrievability: 0.9, meanStabilityDays: 40 };
    expect(computeLevel(e)).toBe("mastered");
    expect(computeLevel({ ...e, maxRecallGapDays: 3 })).toBe("retained");
  });
  it("recent accuracy weights new answers more", () => {
    expect(updateRecentAccuracy(0, 1, 1)).toBe(1);
    const a = updateRecentAccuracy(1, 10, 0);
    expect(a).toBeLessThan(1);
    expect(a).toBeGreaterThan(0.5);
  });
});
