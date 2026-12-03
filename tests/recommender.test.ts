import { describe, expect, it } from "vitest";
import { diversify, examPhase, mulberry32, scoreCandidate, type Candidate, type ScoringContext, type Scored } from "@/lib/recommender/score";
import type { PostType } from "@/lib/posts/schema";

const NOW = Date.UTC(2026, 0, 10);
const DAY = 86_400_000;

function cand(id: string, type: PostType, topicId: string, extra: Partial<Candidate> = {}): Candidate {
  return {
    id, type, topicId, topicName: topicId, courseId: "c1", courseName: "Physics", authorId: "official", authorUsername: "synapse",
    difficulty: 3, itemRating: 1000, likeCount: 0, createdAt: NOW - DAY, ...extra,
  };
}

function ctx(over: Partial<ScoringContext> = {}): ScoringContext {
  return {
    now: NOW, topics: new Map(), cards: new Map(), impressions: new Map(), skips: new Map(), exams: [], following: new Set(),
    userId: "me", typeAffinity: new Map(), savedTopics: new Set(), rng: () => 0, ...over,
  };
}

describe("scoreCandidate (learning-first ranking)", () => {
  it("ranks an overdue, fading review above an unseen question", () => {
    const c = ctx({ cards: new Map([["due", { due: NOW - DAY, retrievability: 0.6, lastReview: NOW - 9 * DAY, reps: 3, lapses: 0 }]]) });
    const due = scoreCandidate(cand("due", "mcq", "t1"), c);
    const fresh = scoreCandidate(cand("new", "mcq", "t2"), c);
    expect(due.isDue).toBe(true);
    expect(due.score).toBeGreaterThan(fresh.score);
    expect(due.reason?.kind).toBe("forgetting");
  });

  it("pushes down cards that are not due and still well remembered", () => {
    const c = ctx({ cards: new Map([["x", { due: NOW + 10 * DAY, retrievability: 0.97, lastReview: NOW - DAY, reps: 4, lapses: 0 }]]) });
    expect(scoreCandidate(cand("x", "mcq", "t1"), c).components.notDue).toBeLessThan(0);
  });

  it("teaches before testing on brand-new topics", () => {
    const c = ctx();
    const concept = scoreCandidate(cand("a", "concept", "t1"), c);
    const quiz = scoreCandidate(cand("b", "mcq", "t1"), c);
    expect(concept.score).toBeGreaterThan(quiz.score);
  });

  it("boosts weak topics and explains why", () => {
    const c = ctx({ topics: new Map([["weak", { level: "learning", ability: 900, attemptCount: 8, correctCount: 2, recentAccuracy: 0.25, overconfidentErrors: 0 }]]) });
    const s = scoreCandidate(cand("q", "mcq", "weak"), c);
    expect(s.components.weakness).toBeGreaterThan(0.5);
    expect(s.reason?.label).toMatch(/missed 6 of 8/);
  });

  it("boosts posts in an upcoming exam's topics", () => {
    const exam = { id: "e", name: "Midterm", courseId: "c1", topicIds: ["t1"], daysUntil: 2, difficulty: "balanced" as const };
    const c = ctx({ exams: [exam] });
    const inExam = scoreCandidate(cand("a", "mcq", "t1"), c);
    const notInExam = scoreCandidate(cand("b", "mcq", "t9"), c);
    expect(inExam.score).toBeGreaterThan(notInExam.score);
    expect(inExam.reason?.label).toBe("Midterm in 2 days");
  });

  it("keeps social and popularity signals small", () => {
    const c = ctx({ following: new Set(["friend"]) });
    const popular = scoreCandidate(cand("a", "concept", "t1", { authorId: "friend", likeCount: 10_000 }), c);
    const plain = scoreCandidate(cand("b", "concept", "t1"), c);
    expect(popular.score - plain.score).toBeLessThan(1);
  });

  it("maps exam distance to phases", () => {
    expect(examPhase(30)).toBe("learn");
    expect(examPhase(10)).toBe("practice");
    expect(examPhase(2)).toBe("review");
  });
});

describe("diversify", () => {
  const s = (id: string, type: PostType, topic: string, score: number, isDue = false): Scored => ({ c: cand(id, type, topic), score, reason: null, isDue, components: {} });

  it("avoids the same topic back-to-back when alternatives exist", () => {
    const pool = [s("a1", "mcq", "A", 5), s("a2", "concept", "A", 4.9), s("a3", "flashcard", "A", 4.8), s("b1", "concept", "B", 3), s("c1", "flashcard", "C", 2.9)];
    const out = diversify(pool, 5);
    for (let i = 1; i < out.length - 1; i++) {
      if (out[i].c.topicId === "A") expect(out[i - 1].c.topicId).not.toBe("A");
    }
  });

  it("never shows the same format three times in a row when it can avoid it", () => {
    const pool = [
      ...Array.from({ length: 6 }, (_, i) => s(`m${i}`, "mcq", `T${i}`, 10 - i * 0.1)),
      s("k1", "concept", "X", 3), s("k2", "flashcard", "Y", 2.5), s("k3", "reel", "Z", 2),
    ];
    const types = diversify(pool, 9).map((x) => x.c.type);
    for (let i = 2; i < types.length; i++) expect(types[i] === types[i - 1] && types[i] === types[i - 2]).toBe(false);
  });

  it("guarantees a due review at least every fourth slot", () => {
    const pool = [
      ...Array.from({ length: 10 }, (_, i) => s(`n${i}`, i % 2 ? "concept" : "reel", `T${i}`, 10 - i * 0.1)),
      s("d1", "mcq", "R1", 0.5, true), s("d2", "flashcard", "R2", 0.4, true), s("d3", "mcq", "R3", 0.3, true),
    ];
    const out = diversify(pool, 10);
    let gap = 0;
    for (const x of out) {
      gap = x.isDue ? 0 : gap + 1;
      expect(gap).toBeLessThanOrEqual(3);
      if (out.filter((y) => y.isDue).length === 3 && x === out[out.length - 1]) break;
    }
  });

  it("is deterministic with a seeded RNG", () => {
    const a = mulberry32(42), b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
