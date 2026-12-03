/**
 * Adaptive difficulty via an Elo-style model (as used in many adaptive learning systems).
 * Each learner has an ability per topic; each item has a difficulty rating.
 * P(correct) = 1 / (1 + 10^((item - ability)/400)).
 * Both update after every answer, so items "learn" their true difficulty from all users.
 */

export const DEFAULT_ABILITY = 1000;

export function itemRatingForDifficulty(difficulty: number): number {
  return 800 + Math.max(1, Math.min(5, difficulty)) * 100; // 900 .. 1300
}

export function expectedCorrect(ability: number, itemRating: number): number {
  return 1 / (1 + Math.pow(10, (itemRating - ability) / 400));
}

export function updateElo(
  ability: number,
  itemRating: number,
  score: number, // 0..1 (confidence-weighted)
  attemptsSoFar: number,
): { ability: number; itemRating: number; expected: number } {
  const expected = expectedCorrect(ability, itemRating);
  // Larger steps while we know little about the learner.
  const kUser = attemptsSoFar < 5 ? 48 : attemptsSoFar < 20 ? 32 : 20;
  const kItem = 8;
  return {
    ability: ability + kUser * (score - expected),
    itemRating: itemRating - kItem * (score - expected),
    expected,
  };
}

/** Score fed to Elo: correct guesses count less than confident correct answers. */
export function eloScore(correct: boolean, confidence: string | null): number {
  if (!correct) return 0;
  if (confidence === "guessed") return 0.6;
  if (confidence === "unknown") return 0.4;
  return 1;
}
