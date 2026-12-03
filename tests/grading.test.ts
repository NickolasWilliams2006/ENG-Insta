import { describe, expect, it } from "vitest";
import { gradeChallenge, gradeFillBlank, gradeMcq, gradeNumeric, gradeTrueFalse, levenshtein, normalizeText, parseNumeric } from "@/lib/posts/grading";
import type { FillBlankPayload, NumericPayload, TrueFalsePayload } from "@/lib/posts/schema";

describe("objective grading", () => {
  it("MCQ and true/false", () => {
    expect(gradeMcq({ correctIndex: 2 }, 2).correct).toBe(true);
    expect(gradeMcq({ correctIndex: 2 }, 1).correct).toBe(false);
    const tf = { statement: "x", answer: false, explanation: "y" } as TrueFalsePayload;
    expect(gradeTrueFalse(tf, false).correct).toBe(true);
    expect(gradeTrueFalse(tf, true).correct).toBe(false);
  });
  it("challenge with options, or self-graded without", () => {
    expect(gradeChallenge({ correctIndex: 1, options: ["a", "b"] } as never, 1, undefined).correct).toBe(true);
    expect(gradeChallenge({} as never, null, true).correct).toBe(true);
    expect(gradeChallenge({} as never, null, false).correct).toBe(false);
  });
});

describe("fill in the blank", () => {
  const p = { text: "The SI unit of flux is the ____.", answers: ["weber", "Wb"], explanation: "." } as FillBlankPayload;
  it("is case/punctuation insensitive", () => {
    expect(gradeFillBlank(p, "  Weber. ").correct).toBe(true);
    expect(gradeFillBlank(p, "wb").correct).toBe(true);
  });
  it("tolerates a small typo on longer answers but flags it", () => {
    const q = { ...p, answers: ["electromagnetic"] };
    const r = gradeFillBlank(q, "electromagnetc");
    expect(r.correct).toBe(true);
    expect(r.feedback).toMatch(/spelling/);
  });
  it("does not accept a different short word", () => {
    expect(gradeFillBlank({ ...p, answers: ["volt"] }, "watt").correct).toBe(false);
    expect(gradeFillBlank(p, "").correct).toBe(false);
  });
  it("normalizes LaTeX wrappers", () => {
    expect(normalizeText("$\\text{N}$")).toBe("n");
    expect(levenshtein("kitten", "sitting")).toBe(3);
  });
});

describe("numeric grading", () => {
  const p = { question: "q", answer: 0.05, units: "Wb", tolerance: 0.02, solution: [], explanation: "." } as unknown as NumericPayload;
  it("parses arithmetic, scientific notation and units", () => {
    expect(parseNumeric("5e-2")).toBeCloseTo(0.05);
    expect(parseNumeric("1/20")).toBeCloseTo(0.05);
    expect(parseNumeric("2 × 3")).toBe(6);
    expect(parseNumeric("50 mWb", "Wb")).toBeCloseTo(0.05);
    expect(parseNumeric("0.05 Wb", "Wb")).toBeCloseTo(0.05);
  });
  it("accepts answers within tolerance", () => {
    expect(gradeNumeric(p, "0.0505").correct).toBe(true);
    expect(gradeNumeric(p, "0.06").correct).toBe(false);
  });
  it("diagnoses unit slips and sign errors", () => {
    expect(gradeNumeric(p, "50").feedback).toMatch(/factor of 1000/);
    expect(gradeNumeric(p, "-0.05").feedback).toMatch(/sign/);
  });
  it("matches a known common mistake", () => {
    const q = { ...p, commonMistakes: [{ answer: 0.1, explanation: "You doubled the area." }] } as NumericPayload;
    expect(gradeNumeric(q, "0.1").feedback).toBe("You doubled the area.");
  });
  it("rejects unreadable input with a message", () => {
    const r = gradeNumeric(p, "banana");
    expect(r.correct).toBe(false);
    expect(r.feedback).toBeTruthy();
  });
});
