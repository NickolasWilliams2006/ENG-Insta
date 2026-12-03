import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import katex from "katex";
import { extractEquation, findDefinitions, generateOffline, toLatex } from "@/lib/generate/offline";
import { quoteAppearsIn, similarity } from "@/lib/generate/verify";
import { extractDocument, extractPlainText } from "@/lib/ingest/extract";
import { latexToPlain, toPlainText } from "@/lib/plain-text";
import type { SourceSection } from "@/lib/generate/types";

const SAMPLES = path.resolve(__dirname, "../samples");

describe("extractEquation", () => {
  it("splits lead-in words from the symbol and stops at trailing prose", () => {
    const r = extractEquation("Intensity I = P/(4πr^2), shared equally over the sphere");
    expect(r).toMatchObject({ lhs: "I", equation: "I = P/(4πr^2)" });
    expect(r?.lead).toMatch(/Intensity/);
  });
  it("keeps function arguments intact and stops at ', where'", () => {
    expect(extractEquation("E(x, t) = E0 sin(kx − ωt), where k is the wavenumber")?.equation).toBe("E(x, t) = E0 sin(kx − ωt)");
  });
  it("ignores comparisons and URLs", () => {
    expect(extractEquation("if a == b then")).toBeNull();
    expect(extractEquation("see https://x.org/?a=1")).toBeNull();
  });
});

describe("toLatex produces valid KaTeX", () => {
  const cases: [string, RegExp][] = [
    ["I = P/(4πr^2)", /\\frac\{P\}\{4\\pi r\^2\}/],
    ["v = √(T/μ)", /\\sqrt/],
    ["B = μ0 I/(2πr)", /\\mu ?_\{0\}/],
    ["F = q v × B", /\\times/],
    ["c = 1/√(μ0 ε0)", /\\frac/],
  ];
  for (const [input, re] of cases) {
    it(input, () => {
      const tex = toLatex(input);
      expect(tex).toMatch(re);
      expect(() => katex.renderToString(tex, { throwOnError: true })).not.toThrow();
    });
  }
});

describe("findDefinitions", () => {
  const sec = (text: string): SourceSection => ({ id: "s1", ordinal: 1, locator: "Slide 2", heading: "Waves", text });
  it("finds 'X is Y' definitions and keeps the link verb", () => {
    const defs = findDefinitions([sec("Wavelength is the distance between two successive crests of a wave.")]);
    expect(defs[0]).toMatchObject({ term: "Wavelength", link: "is the" });
  });
  it("drops relational phrases that aren't terms", () => {
    const defs = findDefinitions([sec("The direction of travel is the axis along which the energy of the wave moves forward.")]);
    expect(defs.find((d) => /direction of travel/i.test(d.term))).toBeUndefined();
  });
  it("keeps possessive law names", () => {
    const defs = findDefinitions([sec("Faraday's law states that a changing magnetic flux induces an emf in a loop.")]);
    expect(defs[0]?.term).toBe("Faraday's law");
  });
});

describe("source grounding", () => {
  it("accepts real quotes (with formatting noise) and rejects invented ones", () => {
    const src = "An electromagnetic wave is a transverse wave: E and B are perpendicular to the direction of travel.";
    expect(quoteAppearsIn("E and B are perpendicular to the direction of travel", src)).toBe(true);
    expect(quoteAppearsIn("“An electromagnetic wave is a **transverse** wave”", src)).toBe(true);
    expect(quoteAppearsIn("Electromagnetic waves need a medium such as air to travel through", src)).toBe(false);
  });
  it("measures near-duplicates", () => {
    expect(similarity("the speed of light in vacuum", "speed of light in a vacuum")).toBeGreaterThan(0.6);
    expect(similarity("hash tables", "fourier series")).toBe(0);
  });
});

describe("offline generation from a real lecture", () => {
  it("extracts slides and generates grounded, valid posts", async () => {
    const pptx = await extractDocument(readFileSync(path.join(SAMPLES, "lecture8-em-waves.pptx")), "pptx");
    expect(pptx.sections.length).toBeGreaterThanOrEqual(10);
    expect(pptx.sections[0].locator).toMatch(/^Slide \d+/);

    const sections: SourceSection[] = pptx.sections.map((s, i) => ({ id: `s${i}`, ordinal: i, ...s }));
    const out = generateOffline(sections, { documentTitle: "Lecture 8 — EM Waves", courseName: "Physics II", existingTopics: ["Electromagnetic Waves", "Polarization"] });
    expect(out.items.length).toBeGreaterThanOrEqual(25);
    expect(out.items.length).toBeLessThanOrEqual(60);
    expect(new Set(out.items.map((i) => i.type)).size).toBeGreaterThanOrEqual(5);

    const byId = new Map(sections.map((s) => [s.id, s]));
    for (const item of out.items) {
      // Every item points at a real section, and its evidence excerpt comes from that section.
      expect(item.sectionId).toBeTruthy();
      const src = byId.get(item.sectionId!)!;
      expect(src).toBeDefined();
      expect(item.locator).toBe(src.locator);
      if (item.excerpt) expect(quoteAppearsIn(item.excerpt.replace(/…$/, ""), `${src.heading} ${src.text}`)).toBe(true);
    }
  });

  it("reads DOCX and PDF with locators", async () => {
    const docx = await extractDocument(readFileSync(path.join(SAMPLES, "lecture8-em-waves-notes.docx")), "docx");
    const pdf = await extractDocument(readFileSync(path.join(SAMPLES, "lecture8-em-waves.pdf")), "pdf");
    expect(docx.sections.length).toBeGreaterThan(2);
    expect(pdf.sections.length).toBeGreaterThan(2);
    expect(pdf.sections[0].locator).toMatch(/p\. ?\d|Page|Slide/i);
  });

  it("splits plain text / markdown on headings", () => {
    const r = extractPlainText("# Limits\nA limit describes the value a function approaches.\n\n# Derivatives\nThe derivative is the instantaneous rate of change.");
    expect(r.sections.map((s) => s.heading)).toEqual(["Limits", "Derivatives"]);
  });
});

describe("plain text for tiles and narration", () => {
  it("turns LaTeX into readable Unicode without changing meaning", () => {
    expect(toPlainText("area $0.020\\,\\text{m}^2$")).toBe("area 0.020 m²");
    expect(latexToPlain("\\frac{kq}{r^{2}}")).toBe("kq/r²");
    expect(latexToPlain("\\sqrt{\\frac{T}{\\mu}}")).toBe("√(T/μ)");
    expect(latexToPlain("\\mu_0")).toBe("μ₀");
  });
  it("keeps fill-in blanks and strips markdown", () => {
    expect(toPlainText("The **SI unit** is the ____.")).toBe("The SI unit is the ____.");
  });
});
