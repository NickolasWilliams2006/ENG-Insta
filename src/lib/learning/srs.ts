import {
  fsrs,
  generatorParameters,
  createEmptyCard,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type { Confidence, SrsCard } from "@/lib/db/schema";

/**
 * Spaced repetition built on FSRS (Free Spaced Repetition Scheduler).
 *
 * FSRS models each memory with Stability (days until recall probability falls to 90%)
 * and Difficulty, and predicts Retrievability R(t) = probability of recall after t days.
 * We schedule the next review for when R is predicted to drop to the requested retention.
 */

export const REQUEST_RETENTION = 0.9;

const scheduler = fsrs(
  generatorParameters({
    request_retention: REQUEST_RETENTION,
    maximum_interval: 365,
    enable_fuzz: true,
    enable_short_term: true,
  }),
);

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  knew: "I knew this",
  somewhat: "Fairly confident",
  guessed: "I guessed",
  unknown: "I didn't know",
};

/**
 * Maps an answer outcome + self-reported confidence to an FSRS grade.
 * Confidence matters: a correct answer that was a guess is not real recall,
 * so it is scheduled much sooner than a confident correct answer.
 */
export function gradeFrom(correct: boolean, confidence: Confidence | null, hintsUsed = 0): Grade {
  if (!correct) return Rating.Again;
  let grade: Grade;
  switch (confidence) {
    case "knew":
      grade = Rating.Easy;
      break;
    case "somewhat":
      grade = Rating.Good;
      break;
    case "guessed":
      grade = Rating.Hard;
      break;
    case "unknown":
      grade = Rating.Again; // lucky guess: treat as not recalled
      break;
    default:
      grade = Rating.Good;
  }
  if (hintsUsed > 0 && grade > Rating.Good) grade = Rating.Good;
  if (hintsUsed > 1 && grade > Rating.Hard) grade = Rating.Hard;
  return grade;
}

/** Flashcard self-rating → grade (the user rates recall directly after flipping). */
export function gradeFromSelfRating(r: "again" | "hard" | "good" | "easy"): Grade {
  return { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy }[r] as Grade;
}

export function toFsrsCard(row: SrsCard | null | undefined, now: Date): Card {
  if (!row) return createEmptyCard(now);
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsedDays,
    scheduled_days: row.scheduledDays,
    learning_steps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as State,
    last_review: row.lastReview ? new Date(row.lastReview) : undefined,
  };
}

export interface ReviewOutcome {
  card: Card;
  retrievabilityBefore: number | null;
  elapsedDays: number;
}

export function review(row: SrsCard | null | undefined, grade: Grade, now: Date): ReviewOutcome {
  const card = toFsrsCard(row, now);
  const retrievabilityBefore = row && row.reps > 0 ? retrievability(row, now) : null;
  const elapsedDays = row?.lastReview ? (now.getTime() - row.lastReview) / 86_400_000 : 0;
  const next = scheduler.next(card, now, grade);
  return { card: next.card, retrievabilityBefore, elapsedDays };
}

/** Predicted probability of recall right now (0..1). New/unreviewed cards return 0. */
export function retrievability(row: Pick<SrsCard, "stability" | "lastReview" | "reps" | "state" | "due" | "difficulty" | "elapsedDays" | "scheduledDays" | "learningSteps" | "lapses">, now: Date | number = new Date()): number {
  if (!row.lastReview || row.reps === 0) return 0;
  const t = typeof now === "number" ? new Date(now) : now;
  return scheduler.get_retrievability(toFsrsCard(row as SrsCard, t), t, false);
}

/** Predicted retrievability `days` from now — used for "likely to be forgotten" forecasts. */
export function retrievabilityIn(row: SrsCard, days: number, now = Date.now()): number {
  return retrievability(row, now + days * 86_400_000);
}

export function intervalLabel(ms: number): string {
  const mins = ms / 60_000;
  if (mins < 60) return `${Math.max(1, Math.round(mins))} min`;
  const hours = mins / 60;
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} d`;
  const months = days / 30;
  if (months < 12) return `${months.toFixed(months < 3 ? 1 : 0)} mo`;
  return `${(days / 365).toFixed(1)} y`;
}

export { Rating, State };
