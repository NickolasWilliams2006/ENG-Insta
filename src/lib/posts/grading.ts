import { evaluate, unit as mathUnit } from "mathjs";
import type {
  ChallengePayload,
  FillBlankPayload,
  McqPayload,
  NumericPayload,
  TrueFalsePayload,
} from "./schema";

/**
 * Answer checking shared by client (instant feedback) and server (source of truth).
 */

export interface GradeResult {
  correct: boolean;
  score: number; // 0..1
  feedback?: string; // e.g. matched common mistake explanation
  normalized?: string;
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/\$+/g, "")
    .replace(/\\(text|mathrm|operatorname)\{([^}]*)\}/g, "$2")
    .replace(/[\s]+/g, " ")
    .replace(/^[\s.,;:!?'"()]+|[\s.,;:!?'"()]+$/g, "")
    .replace(/\s*([=+\-*/^(),])\s*/g, "$1")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function gradeMcq(p: Pick<McqPayload, "correctIndex">, selected: number): GradeResult {
  const correct = selected === p.correctIndex;
  return { correct, score: correct ? 1 : 0 };
}

export function gradeTrueFalse(p: TrueFalsePayload, answer: boolean): GradeResult {
  const correct = answer === p.answer;
  return { correct, score: correct ? 1 : 0 };
}

export function gradeFillBlank(p: FillBlankPayload, input: string): GradeResult {
  const given = normalizeText(input);
  if (!given) return { correct: false, score: 0, normalized: given };
  for (const ans of p.answers) {
    const target = normalizeText(ans);
    if (given === target) return { correct: true, score: 1, normalized: given };
    const asNum = Number(given), targetNum = Number(target);
    if (!Number.isNaN(asNum) && !Number.isNaN(targetNum) && target !== "" && Math.abs(asNum - targetNum) <= 1e-9 * Math.max(1, Math.abs(targetNum))) {
      return { correct: true, score: 1, normalized: given };
    }
    const tolerance = target.length >= 10 ? 2 : target.length >= 5 ? 1 : 0;
    if (tolerance && levenshtein(given, target) <= tolerance) {
      return { correct: true, score: 1, normalized: given, feedback: `Accepted (watch the spelling: “${ans}”).` };
    }
  }
  return { correct: false, score: 0, normalized: given };
}

/** Parses a numeric answer that may contain arithmetic, constants, scientific notation, or units. */
export function parseNumeric(input: string, expectedUnits?: string): number | null {
  const raw = input.trim().replace(/×/g, "*").replace(/−/g, "-").replace(/,(?=\d{3}\b)/g, "");
  if (!raw) return null;
  // Try with units first, converting to the expected unit when both are present.
  if (expectedUnits) {
    try {
      const u = mathUnit(raw);
      return u.toNumber(expectedUnits);
    } catch {
      /* not a unit expression */
    }
    // Strip a trailing copy of the expected unit text, e.g. "12.5 N"
    const stripped = raw.replace(new RegExp(`\\s*${escapeRegExp(expectedUnits)}\\s*$`), "");
    if (stripped !== raw) return parseNumeric(stripped);
  }
  try {
    const v = evaluate(raw);
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (v && typeof v === "object" && "toNumber" in v && typeof v.toNumber === "function") {
      const n = expectedUnits ? v.toNumber(expectedUnits) : v.toNumber();
      return Number.isFinite(n) ? n : null;
    }
  } catch {
    /* fallthrough */
  }
  const m = raw.match(/^[-+]?\d*\.?\d+(e[-+]?\d+)?/i);
  return m ? Number(m[0]) : null;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function close(a: number, b: number, rel: number): boolean {
  if (b === 0) return Math.abs(a) <= 1e-6;
  return Math.abs(a - b) <= rel * Math.abs(b);
}

export function gradeNumeric(p: NumericPayload, input: string): GradeResult {
  const value = parseNumeric(input, p.units);
  if (value === null) return { correct: false, score: 0, feedback: "Couldn't read that as a number." };
  const tol = p.tolerance ?? 0.02;
  if (close(value, p.answer, tol)) return { correct: true, score: 1, normalized: String(value) };
  for (const m of p.commonMistakes ?? []) {
    if (close(value, m.answer, Math.max(tol, 0.005))) {
      return { correct: false, score: 0, feedback: m.explanation, normalized: String(value) };
    }
  }
  // Off by a power of ten is a classic unit slip worth flagging.
  for (const k of [10, 100, 1000, 1e6]) {
    if (close(value * k, p.answer, tol) || close(value / k, p.answer, tol)) {
      return { correct: false, score: 0, feedback: `You're off by a factor of ${k} — check your unit conversions.`, normalized: String(value) };
    }
  }
  if (close(-value, p.answer, tol)) {
    return { correct: false, score: 0, feedback: "Right magnitude, wrong sign — check your sign convention.", normalized: String(value) };
  }
  return { correct: false, score: 0, normalized: String(value) };
}

export function gradeChallenge(p: ChallengePayload, selected: number | null, selfCorrect?: boolean): GradeResult {
  if (p.options && p.correctIndex !== undefined && selected !== null) {
    const correct = selected === p.correctIndex;
    return { correct, score: correct ? 1 : 0 };
  }
  return { correct: !!selfCorrect, score: selfCorrect ? 1 : 0 };
}
