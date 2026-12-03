import { describe, expect, it } from "vitest";
import { extractPlainText, normalizeMarkdown, splitLatexEquations } from "@/lib/ingest/extract";
import { generateOffline, isComputedValue } from "@/lib/generate/offline";
import type { SourceSection } from "@/lib/generate/types";

describe("normalizeMarkdown", () => {
  it("turns list items (incl. checkboxes and numbered steps) into bullets", () => {
    expect(normalizeMarkdown("- one thing\n* two\n1. three\n- [ ] four")).toBe("• one thing\n• two\n• three\n• four");
  });
  it("turns two-column table rows into term: meaning and drops header/separator", () => {
    const md = "| Term | Meaning |\n| --- | --- |\n| Accuracy | Conformity to the true value |\n| Span | Linear operating range |";
    expect(normalizeMarkdown(md).trim()).toBe("Accuracy: Conformity to the true value\nSpan: Linear operating range");
  });
  it("joins wider rows with ' | ' and skips empty cells", () => {
    const md = "| Ch | Quantity | Formula |\n| --- | --- | --- |\n| 4 | Angular frequency | ω = 2πf |";
    expect(normalizeMarkdown(md).trim()).toBe("4 | Angular frequency | ω = 2πf");
  });
  it("splits a display-math block into one $$…$$ line per equation", () => {
    const md = "$$\nx = A\\cos(\\omega t), \\qquad \\omega = 2\\pi f\n$$";
    expect(normalizeMarkdown(md)).toBe("$$x = A\\cos(\\omega t)$$\n$$\\omega = 2\\pi f$$");
    expect(splitLatexEquations("a = \\frac{1}{2}, \\quad b = c")).toEqual(["a = \\frac{1}{2}", "b = c"]);
    expect(splitLatexEquations("Z_{series\\ RLC} = R")).toEqual(["Z_{series\\ RLC} = R"]); // \qquad inside braces is not a split
  });
  it("drops bold and code markers but keeps the words", () => {
    expect(normalizeMarkdown("Use **phasors** with `AOE2054_Toolkit2`")).toBe("Use phasors with AOE2054_Toolkit2");
  });
});

describe("isComputedValue", () => {
  it("skips worked numbers but keeps formulas", () => {
    for (const e of ["Z_L = j377 Ω, Z_C = −j265.3 Ω", "I = jωC V = 0.1786∠−91°", "L = 10 mH in", "Z_p = 1.923 − j9.615", "(10.61 + j10.61) + (14.49 + j3.88) = 25.10 + j14.49"]) {
      expect(isComputedValue(e), e).toBe(true);
    }
    for (const e of ["ω = 2πf", "x = 2 sin(ωt)", "Q = CV, i = C dv/dt", "V_rms = 0.707 V_pk", "Z = R + jX"]) {
      expect(isComputedValue(e), e).toBe(false);
    }
  });
});

const GUIDE = `# Study guide

## How to use this guide

Three habits prevent most lost points:

- Convert Hz to rad/s first: ω = 2πf, so 60 Hz = 377 rad/s.
- Check whether a voltage or current is peak or rms before computing power.

## Resonance

$$
\\omega_0 = \\frac{1}{\\sqrt{LC}}, \\qquad Q = \\frac{\\omega_0 L}{R}
$$

At resonance the inductive and capacitive reactances cancel, so the series impedance is just R and is at its minimum.

## Worked examples

| Example | Setup | Answer |
| --- | --- | --- |
| Currents into R = 50 Ω, L = 1 H | Z_L = j377 Ω, Z_C = −j265.3 Ω | 0.200∠0° A |

## Method

1. Convert the answer back: magnitude M and angle θ give M cos(ωt + θ).
2. Set ω = 0: capacitors open, inductors short.

## Binary

Bit: one single binary digit of data. Nibble: four bits taken together. Byte: eight bits taken together.

## Sensor specifications

| Term | Meaning |
| --- | --- |
| Accuracy | Conformity of the measurement to the true value |
| Resolution | Smallest measurable increment of the reading |
| Linearity | Conformity to an ideal linear calibration curve |
`;

function generate(md: string, maxItems?: number) {
  const sections: SourceSection[] = extractPlainText(md).sections.map((s, i) => ({ id: `s${i}`, ordinal: i, ...s }));
  return { sections, out: generateOffline(sections, { documentTitle: "Study guide", courseName: "AOE 2054", existingTopics: [], maxItems }) };
}

describe("offline generation from Markdown notes", () => {
  const { sections, out } = generate(GUIDE);
  const text = JSON.stringify(out.items.map((i) => [i.title, i.payload]));

  it("leaves no list markers or table syntax in drafts", () => {
    expect(text).not.toMatch(/— - |\| --- \|/);
  });
  it("uses LaTeX equations verbatim instead of converting them twice", () => {
    const eq = out.items.find((i) => i.title.startsWith("Equation recall") && JSON.stringify(i.payload).includes("omega_0"));
    expect(eq).toBeDefined();
    expect((eq!.payload as { back: string }).back.startsWith("$$\\omega_0 = \\frac{1}{\\sqrt{LC}}$$")).toBe(true);
  });
  it("makes no equation card from worked numbers", () => {
    expect(text).not.toMatch(/j377/);
  });
  it("never treats step labels as vocabulary terms", () => {
    const terms = out.items.filter((i) => i.title.startsWith("Define:")).map((i) => i.title);
    expect(terms.some((t) => /Convert|Set ω/.test(t))).toBe(false);
  });
  it("only makes false statements from parallel siblings", () => {
    for (const it of out.items.filter((i) => i.type === "truefalse")) {
      const p = it.payload as { statement: string; answer: boolean };
      if (p.answer) continue;
      const pair = [["Bit", "Nibble", "Byte"], ["Accuracy", "Resolution", "Linearity"]].find((g) => g.some((w) => p.statement.startsWith(w)));
      expect(pair, p.statement).toBeDefined();
    }
  });
  it("keeps later sections when the draft count is capped", () => {
    const capped = generate(GUIDE, 8).out;
    const lastHalf = new Set(sections.slice(Math.floor(sections.length / 2)).map((s) => s.id));
    expect(capped.items.some((i) => i.sectionId && lastHalf.has(i.sectionId))).toBe(true);
  });
});
