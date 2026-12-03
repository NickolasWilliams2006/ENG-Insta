/**
 * XP rules. Designed to reward *learning and retention*, not screen time:
 *  - correct answers earn more on harder items
 *  - recalling something after a long gap earns a retention bonus
 *  - reviewing due cards earns a bonus (that's when practice helps most)
 *  - passive reading earns a tiny, capped amount
 */

export interface XpInput {
  correct: boolean;
  difficulty: number; // 1..5
  wasDue: boolean; // card was due for review
  elapsedDays: number; // since previous review (0 for first exposure)
  previouslyMissed: boolean; // user got this wrong before
  isFlashcard: boolean;
  selfRating?: "again" | "hard" | "good" | "easy";
}

export function xpForAttempt(i: XpInput): { amount: number; reasons: string[] } {
  const reasons: string[] = [];
  let amount = 0;
  if (i.isFlashcard) {
    const base = { again: 1, hard: 4, good: 6, easy: 7 }[i.selfRating ?? "good"];
    amount += base;
    reasons.push("flashcard review");
  } else if (i.correct) {
    amount += Math.round(10 * (0.8 + 0.1 * i.difficulty));
    reasons.push("correct answer");
  } else {
    amount += 2;
    reasons.push("attempt");
  }
  const succeeded = i.isFlashcard ? i.selfRating !== "again" : i.correct;
  if (succeeded && i.wasDue) {
    amount += 5;
    reasons.push("due review");
  }
  if (succeeded && i.elapsedDays >= 7) {
    amount += 10;
    reasons.push("long-term recall");
  }
  if (succeeded && i.previouslyMissed) {
    amount += 3;
    reasons.push("recovered a miss");
  }
  return { amount, reasons };
}

export const READ_XP = 1;
export const READ_XP_DAILY_CAP = 15;
export const DAILY_GOAL_BONUS = 25;
export const MASTERY_BONUS = 100;
export const RETAINED_BONUS = 40;

/** Level curve: level n requires 50·(n-1)² XP. */
export function levelFromXp(xp: number): { level: number; current: number; next: number; progress: number } {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const current = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, current, next, progress: (xp - current) / (next - current) };
}

/** YYYY-MM-DD for a timestamp in the user's timezone (offset from Date.getTimezoneOffset()). */
export function dayKey(ts: number, tzOffsetMinutes = 0): string {
  return new Date(ts - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

export function previousDay(day: string): string {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
