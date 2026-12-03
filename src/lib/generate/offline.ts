import type {
  CarouselPayload,
  ConceptPayload,
  FillBlankPayload,
  FlashcardPayload,
  McqPayload,
  ReelPayload,
  TrueFalsePayload,
} from "@/lib/posts/schema";
import { validatePayload } from "@/lib/posts/schema";
import type { GeneratedItem, GenerationOptions, GenerationOutput, SourceSection } from "./types";
import { similarity } from "./verify";

/**
 * Offline generator — works without any AI API key.
 *
 * It never invents content: every item is assembled from sentences that literally
 * appear in the uploaded material (definitions, equations, bullet points), so source
 * accuracy is guaranteed by construction. What it can't do (and the Claude engine can):
 * write new explanations, worked calculation problems, or conceptual challenges.
 */

interface Definition {
  term: string;
  link: string; // the linking phrase as written: "is", "is the", "refers to", ":" …
  definition: string; // predicate, e.g. "the rate of change of ..."
  sentence: string; // full source sentence (used as excerpt)
  section: SourceSection;
}

interface Equation {
  equation: string;
  lhs: string; // the quantity the equation gives, e.g. "I"
  context: string; // lead-in words or a nearby line explaining it ("" if none)
  section: SourceSection;
  sentence: string;
  latex?: boolean; // already written in LaTeX (a "$$…$$" line), so it is rendered as-is
}

const DEF_PATTERNS: RegExp[] = [
  /^(?:the |an? )?([A-Za-z][\w'’\- ()]{1,48}?) ((?:is|are) (?:defined as|called|known as)) (.{12,240})$/i,
  /^(?:the |an? )?([A-Za-z][\w'’\- ()]{1,48}?) (refers to|means|describes|measures|states that|is the|are the|is a|is an) (.{12,240})$/i,
  /^([A-Z][\w'’\- ()]{1,48}?)\s*([:—–])\s+(.{12,240})$/,
];

const BAD_TERMS = /^(this|that|it|there|these|those|here|which|what|they|we|you|he|she|one|each|example|note|figure|slide|page|answer|solution|step|so|thus|then|now|also|but|and|all|both|today|next|stress|have|remember|recall|show|ask|demo|tell|make|let|use|common|mnemonic|worked|units|plug|see|try|compare|emphasize|point out|its|their|his|her|our|your|for|in|on|at|if|when|because)\b/i;
// Step labels ("Convert the answer back: …", "Set ω = 0: …") are instructions, not terms.
const IMPERATIVE = /^(convert|set|check|solve|find|replace|assume|add|subtract|multiply|divide|put|type|pick|read|rework|confirm|copy|run|evaluate|keep|zero|flip|draw|write|compute|calculate|apply|identify|sample|choose|start|go|open|click|enter|record|measure)\b/i;
// Question and exercise labels ("Q1 resonance", "HW 5", "Example 3") aren't concepts.
const LABEL = /^(q|hw|ch|chapter|lecture|lec|example|exam|problem|part|step)\s*\d/i;
// Relational phrases ("direction of travel", "distance between crests") make poor flashcard terms.
const RELATIONAL = /\b(of|between|in|on|at|for|to|from|with|by|across|through|into|over|under|per)\b/i;
const QUANTIFIER = /^(any|every|some|most|many|few|other|another|such)\b/i;

/** Instructor speaker notes are commentary ("Stress that…", "Demo: …"), not source facts for definitions. */
function bodyText(section: SourceSection): string {
  return section.text.split(/\n?Speaker notes:/i)[0];
}

function sentences(text: string): string[] {
  return text
    .replace(/^•\s*/gm, "")
    .split(/(?<=[.!?])\s+(?=[A-Z(])|\n+/)
    .map((s) => s.replace(/^Speaker notes:\s*/i, "").trim())
    .filter((s) => s.length >= 15 && s.length <= 320)
    .filter((s) => !/^\$\$.*\$\$$/.test(s) && !s.includes(" | ")); // equations and wide table rows aren't prose
}

function isEquationLike(line: string): boolean {
  if (!line.includes("=") || line.length > 140 || line.length < 3) return false;
  if (/https?:|==|=>|<=|!=/.test(line)) return false;
  const left = line.split("=")[0].trim();
  // left side should be short and symbolic (e.g. "F", "ε", "v_f", "Φ_B")
  return left.length > 0 && left.length <= 18 && /[A-Za-zα-ωΑ-Ω]/.test(left) && left.split(" ").length <= 3;
}

function stripPunct(s: string) {
  return s.replace(/[.;,:]+$/, "").trim();
}

export function findDefinitions(sections: SourceSection[]): Definition[] {
  const defs: Definition[] = [];
  const seen = new Set<string>();
  for (const section of sections) {
    for (const sent of sentences(bodyText(section))) {
      for (const [pi, re] of DEF_PATTERNS.entries()) {
        const m = sent.match(re);
        if (!m) continue;
        const term = stripPunct(m[1]).replace(/^(the|an?)\s+/i, "");
        const link = m[2].trim();
        const definition = stripPunct(m[3]);
        const words = term.split(/\s+/).length;
        if (words > (pi === 2 ? 4 : 5) || BAD_TERMS.test(term) || IMPERATIVE.test(term) || LABEL.test(term) || QUANTIFIER.test(term) || /\d{3,}/.test(term) || term.length < 3) continue;
        if (RELATIONAL.test(term) && !/['’]s\b/.test(term)) continue;
        if (pi === 2 && /\b(is|are|was|were|has|have|had|gives?|means|becomes?|must|can|will|should|does|do)\b/i.test(term)) continue; // keep "Faraday's law", drop "direction of travel"
        if (/^(and|or)\b|\band\b/i.test(term) && words <= 3 && term.length < 8) continue; // "E and B"
        if (definition.split(/\s+/).length < 4) continue;
        const key = term.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        defs.push({ term, link, definition, sentence: sent, section });
        break;
      }
    }
  }
  return defs;
}

/** Positions in `s` that sit outside any (), [] or {} — so "E(x, t)" isn't split at its comma. */
function depthZero(s: string): boolean[] {
  let d = 0;
  return [...s].map((ch) => {
    if ("([{".includes(ch)) d++;
    else if (")]}".includes(ch)) d = Math.max(0, d - 1);
    return d === 0;
  });
}

const RHS_STOPS = [
  /,\s+where\b/gi,
  /;\s/g,
  /\s[—–]\s/g,
  /\.\s+[A-Z]/g,
  /,\s+(?=[a-z]{2,}\b)/g,
  /\s+\((?=[a-z]{3,}\b)/g,
  /\s+(?=(?!(?:sqrt|sinh|cosh|tanh)\b)[a-z]{4,}\b)/g, // a prose word after the math
];

/**
 * Pulls one "lhs = rhs" relation out of a line of prose. The left side runs back to the previous clause
 * boundary (lead-in words like "Intensity" are kept as context, the symbol "I" as the lhs); the right side
 * stops at the first trailing clause (", where…", ", shared equally…", "; …", a new sentence).
 */
export function extractEquation(segment: string): { equation: string; lhs: string; lead: string } | null {
  if (/https?:|==|=>|<=|!=/.test(segment)) return null;
  const idx = segment.indexOf("=");
  if (idx <= 0) return null;
  const zero = depthZero(segment);
  let cut = -1;
  for (let i = idx - 1; i >= 0; i--) {
    if (zero[i] && ",:;".includes(segment[i])) {
      cut = i;
      break;
    }
  }
  const lead0 = segment.slice(0, cut + 1).replace(/[\s,:;]+$/, "");
  const leftTokens = segment.slice(cut + 1, idx).trim().split(/\s+/).filter(Boolean);
  const dropped: string[] = [];
  // Natural-language words before the symbol ("Wave speed v") become context, not part of the equation.
  const isWord = (t: string) =>
    (/^[A-Za-z][a-z'’]{2,}$/.test(t) && !/^(sin|cos|tan|log|ln|exp)$/.test(t)) || /^(is|by|as|of|so|at|in|on|to|be|if|a|an)$/i.test(t);
  while (leftTokens.length > 1 && isWord(leftTokens[0])) dropped.push(leftTokens.shift()!);
  const lhs = leftTokens.join(" ");
  const rhsAll = segment.slice(idx + 1);
  const rz = depthZero(rhsAll);
  let stop = rhsAll.length;
  for (const re of RHS_STOPS) {
    for (const m of rhsAll.matchAll(re)) {
      if (m.index !== undefined && rz[m.index]) {
        stop = Math.min(stop, m.index);
        break;
      }
    }
  }
  const rhs = stripPunct(rhsAll.slice(0, stop)).trim();
  const equation = `${lhs} = ${rhs}`;
  if (!rhs || !isEquationLike(equation)) return null;
  const lead = [lead0, dropped.join(" ")]
    .filter(Boolean)
    .join(", ")
    .replace(/(\s+(is|are|gives|becomes|equals|by|as|of))+$/i, "")
    .trim();
  return { equation, lhs, lead };
}

/**
 * A worked number ("Z_L = j377 Ω", "(10.61 + j10.61) + (14.49 + j3.88) = 25.10 + j14.49") is an answer,
 * not a relation worth memorizing.
 */
export function isComputedValue(equation: string): boolean {
  const pieces = equation.split(/,\s+(?=[A-Za-zα-ωΑ-Ω][\w()α-ωΑ-Ω]*\s*=)/);
  if (pieces.length > 1) return pieces.some((p) => isComputedValue(p));
  const parts = equation.split("=");
  const lhs = parts[0];
  const rhs = parts[parts.length - 1].trim(); // the final result of a chain like "I = jωC V = 0.1786∠−91°"
  const NUMBER = /^[−\-+]?\s*j?\s*\d[\d.,\s]*(?:[eE×x][\d\s−\-+^⁰-⁹]+)?\s*(?:[a-zA-ZΩµ°%/²³]{0,5})?\s*(?:[∠]\s*[−\-+]?\d[\d.]*\s*°?)?$/;
  const numericSum = /^[\s()\d.,+−\-j×]+$/;
  // "10 mH in series…", "−3 dB and the…": a number and unit, then prose — a measured value, not a formula.
  const VALUE_THEN_PROSE =
    /^[−\-+]?\s*j?\s*\d[\d.,]*\s*(?:[kMmµun]?(?:Ω|H|F|V|A|W|Hz|VA|VAR|dB|s)|rad\/s|°|%)\s+(?:in|at|and|the|for|so|of|on|to|is|or|as|with|when|from|which)\b/;
  const COMPLEX = /^[−\-+]?\s*\d[\d.,]*\s*[−\-+]\s*j\s*\d[\d.,]*\s*(?:Ω|V|A)?$/; // "1.923 − j9.615"
  return NUMBER.test(rhs) || VALUE_THEN_PROSE.test(rhs) || COMPLEX.test(rhs) || numericSum.test(lhs.trim()) || (/\d\.\d/.test(lhs) && !/[a-zA-Zα-ωΑ-Ω]{2,}/.test(lhs.replace(/\bj\d/g, "")));
}

/** Where one line holds several relations: "…; …" or "v_C = … and i_L = …". */
const EQUATION_JOIN = /;\s+|\s+and\s+(?=[A-Za-zα-ωΑ-Ω_][\w()α-ωΑ-Ω₀-₉]*\s*=)/;

export function findEquations(sections: SourceSection[]): Equation[] {
  const out: Equation[] = [];
  const seen = new Set<string>();
  for (const section of sections) {
    // Equations come from the slide/page body only — speaker notes are commentary, not the source of record.
    const lines = bodyText(section)
      .split("\n")
      .map((l) => l.replace(/^•\s*/, "").trim())
      .filter(Boolean);
    const isProse = (x: string) => x.length > 10 && !x.includes("=") && !x.startsWith("$$") && !x.includes(" | ");
    lines.forEach((line, i) => {
      const add = (eq: Omit<Equation, "section">) => {
        const key = eq.equation.replace(/\s+/g, "");
        if (seen.has(key) || isComputedValue(eq.equation)) return;
        seen.add(key);
        out.push({ ...eq, section });
      };
      // Already-LaTeX display math ("$$…$$", one equation per line after normalizeMarkdown).
      const math = line.match(/^\$\$(.+)\$\$$/);
      if (math) {
        const tex = math[1].trim();
        const eqAt = tex.indexOf("=");
        if (eqAt <= 0) return;
        const context = [...lines.slice(0, i)].reverse().find((x) => !x.startsWith("$$"));
        add({ equation: tex, lhs: tex.slice(0, eqAt).trim(), context: context && isProse(context) ? context.replace(/:$/, "") : "", sentence: line, latex: true });
        return;
      }
      // Table rows ("label | cell | cell"): each cell on its own, the row label as context.
      if (line.includes(" | ")) {
        const cells = line.split(" | ");
        const label = cells[0].includes("=") ? "" : cells[0];
        for (const cell of cells) {
          for (const seg of cell.split(EQUATION_JOIN)) {
            const found = extractEquation(seg);
            if (found) add({ equation: found.equation, lhs: found.lhs, context: found.lead.length >= 3 ? found.lead : label, sentence: line });
          }
        }
        return;
      }
      for (const seg of line.split(EQUATION_JOIN)) {
        const found = extractEquation(seg);
        if (!found) continue;
        const neighbour = [lines[i - 1] ?? "", lines[i + 1] ?? ""].map((x) => x.trim()).find(isProse);
        const context = found.lead.length >= 3 ? found.lead : (neighbour ?? "");
        add({ equation: found.equation, lhs: found.lhs, context, sentence: line });
      }
    });
  }
  return out;
}

function bulletPoints(section: SourceSection): string[] {
  return section.text
    .split("\n")
    .filter((l) => l.startsWith("• "))
    .map((l) => l.slice(2).trim())
    .filter((l) => l.length >= 8 && l.length <= 160);
}

const SIMPLE_LHS = /^[A-Za-zα-ωΑ-Ω][A-Za-z0-9_α-ωΑ-Ω]{0,5}$/;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const normalizeTitle = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function truncate(s: string, n: number) {
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let x = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Picks the best existing course topic for a section by keyword overlap. */
export function matchTopic(text: string, topics: string[], fallback: string): string {
  let best = fallback;
  let bestScore = 0.22; // below this, a new document-level topic is better than a wrong existing one
  for (const t of topics) {
    const s = similarity(t, text) * 3 + (text.toLowerCase().includes(t.toLowerCase()) ? 0.5 : 0);
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  return best;
}

export function generateOffline(sections: SourceSection[], opts: GenerationOptions): GenerationOutput {
  const items: GeneratedItem[] = [];
  const fallbackTopic = opts.documentTitle.replace(/^(lecture|notes?|chapter|week)\s*\d*\s*[—:\-–]\s*/i, "").slice(0, 60) || opts.documentTitle;
  const topicOf = (s: SourceSection) => matchTopic(`${s.heading} ${s.text}`, opts.existingTopics, fallbackTopic);
  const push = (item: Omit<GeneratedItem, "verified" | "uncertainty" | "tags"> & { tags?: string[] }) => {
    const v = validatePayload(item.type, item.payload);
    if (!v.ok) return;
    items.push({ ...item, payload: v.payload, verified: true, uncertainty: null, tags: item.tags ?? [] });
  };
  const ref = (s: SourceSection, excerpt: string) => ({ sectionId: s.id, locator: s.locator, excerpt: truncate(excerpt, 300) });

  const defs = findDefinitions(sections);
  const eqs = findEquations(sections);
  opts.onProgress?.(0.3, `Found ${defs.length} definitions and ${eqs.length} equations`);

  // 1) Definitions → flashcards, fill-in-the-blank, matching MCQs, true/false
  defs.forEach((d, i) => {
    const topic = topicOf(d.section);
    push({
      type: "flashcard",
      title: `Define: ${d.term}`,
      topicName: topic,
      difficulty: 2,
      caption: `Recall it before you flip. From ${d.section.locator}.`,
      payload: { front: `What is **${d.term}**?`, back: d.sentence } satisfies FlashcardPayload,
      ...ref(d.section, d.sentence),
    });
    const termRe = new RegExp(d.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (termRe.test(d.sentence) && i % 2 === 0) {
      push({
        type: "fillblank",
        title: `Fill in: ${truncate(d.definition, 50)}`,
        topicName: topic,
        difficulty: 3,
        caption: "Type the missing term.",
        payload: {
          text: d.sentence.replace(termRe, "____"),
          answers: [d.term],
          explanation: `From ${d.section.locator}: “${d.sentence}”`,
        } satisfies FillBlankPayload,
        ...ref(d.section, d.sentence),
      });
    }
  });

  if (defs.length >= 3) {
    defs.forEach((d, i) => {
      if (i % 2 === 1) return;
      // Distractors from nearby sections are plausible; terms from unrelated chapters are giveaways.
      const near = defs
        .filter((o) => o !== d && normalizeTitle(o.term) !== normalizeTitle(d.term))
        .sort((a, b) => Math.abs(a.section.ordinal - d.section.ordinal) - Math.abs(b.section.ordinal - d.section.ordinal))
        .slice(0, 6);
      const distractors = shuffle(near, i + 7).slice(0, 3);
      const options = shuffle([d, ...distractors], i + 3);
      push({
        type: "mcq",
        title: `Which term fits? (${d.section.locator})`,
        topicName: topicOf(d.section),
        difficulty: 2,
        caption: "Match the definition to the term.",
        payload: {
          question: `Which term is described by: “${truncate(d.definition, 220)}”?`,
          options: options.map((o) => o.term),
          correctIndex: options.indexOf(d),
          explanation: `From ${d.section.locator}: “${d.sentence}”`,
          optionExplanations: options.map((o) =>
            o === d ? "Correct — this is the definition given in your notes." : `${o.term}: ${truncate(o.definition, 140)}`,
          ),
        } satisfies McqPayload,
        ...ref(d.section, d.sentence),
      });
    });
    const phrase = (term: string, link: string, def: string) =>
      link === ":" || link === "—" || link === "–" ? `${cap(term)}: ${def}.` : `${cap(term)} ${link} ${def}.`;
    const isLabel = (d: Definition) => d.link === ":" || d.link === "—" || d.link === "–";
    const parallel = (a: Definition, b: Definition) =>
      a.section.id === b.section.id &&
      a.definition.length <= 60 &&
      b.definition.length <= 60 &&
      a.term.split(/\s+/).length <= 3 &&
      b.term.split(/\s+/).length <= 3 &&
      a.definition.includes("=") === b.definition.includes("=") &&
      /^\d/.test(a.definition) === /^\d/.test(b.definition);
    defs.filter((_, k) => k % 2 === 0).forEach((d, i) => {
      // Swap only with a sibling definition (same phrasing, at most 2 sections away), so a false
      // statement is a plausible mix-up rather than an obvious non-sequitur.
      const others = defs.filter(
        (o) => o !== d && o.link === d.link && (isLabel(d) ? parallel(d, o) : Math.abs(o.section.ordinal - d.section.ordinal) <= 2),
      );
      // "Label: text" lines are often unrelated bullets; without a parallel sibling (Bit / Byte / Word)
      // a swap would be a non-sequitur and the true version alone is too easy, so skip it.
      if (isLabel(d) && !others.length) return;
      const other = others.length ? others[(i * 3 + 1) % others.length] : null;
      if (i % 2 === 0 && !other) return;
      const swap = i % 2 === 0 && !!other;
      push({
        type: "truefalse",
        title: `True or false: ${d.term}`,
        topicName: topicOf(d.section),
        difficulty: 2,
        caption: "Swipe right for true, left for false.",
        payload: {
          statement: swap ? phrase(d.term, d.link, other!.definition) : phrase(d.term, d.link, d.definition),
          answer: !swap,
          explanation: swap
            ? `False — that describes ${other!.term}. Your notes (${d.section.locator}) say: “${d.sentence}”`
            : `True — ${d.section.locator}: “${d.sentence}”`,
        } satisfies TrueFalsePayload,
        ...ref(d.section, d.sentence),
      });
    });
  }

  // 2) Equations → recall flashcards (variables with meanings require an AI engine)
  eqs.forEach((e) => {
    push({
      type: "flashcard",
      title: `Equation recall: ${truncate(e.context || e.section.heading, 50)}`,
      topicName: topicOf(e.section),
      difficulty: 3,
      caption: `Write the relationship from memory, then flip. ${e.section.locator}.`,
      payload: {
        front: [
          `**${e.section.heading}**`,
          e.context && normalizeTitle(e.context) !== normalizeTitle(e.section.heading) ? truncate(e.context.replace(/[:.]$/, ""), 120) : "",
          e.latex
            ? e.lhs.length <= 16 && !/[=,]/.test(e.lhs)
              ? `Write the equation for $${e.lhs}$.`
              : "Write the relation from memory."
            : SIMPLE_LHS.test(e.lhs)
              ? `Write the equation for $${toLatex(e.lhs)}$.`
              : "Write the relation from memory.",
        ]
          .filter(Boolean)
          .join(" — "),
        back: e.latex
          ? `$$${e.equation}$$\n\n_${e.section.locator}${e.context ? `: ${truncate(e.context, 160)}` : ""}_`
          : `$$${toLatex(e.equation)}$$\n\n_${e.section.locator}: “${truncate(e.sentence, 160)}”_`,
      } satisfies FlashcardPayload,
      ...ref(e.section, e.sentence),
    });
  });

  // 3) Sections with bullet points → concept cards; the richest become reels
  const rich = sections
    .map((s) => ({ s, pts: bulletPoints(s) }))
    .filter((x) => x.pts.length >= 2 && x.pts.filter((p) => p.split(/\s+/).length >= 6).length >= 2)
    .filter((x) => normalizeTitle(x.s.heading) !== normalizeTitle(opts.documentTitle) && !/^summary$/i.test(x.s.heading.trim()));
  rich.forEach(({ s, pts }, i) => {
    push({
      type: "concept",
      title: s.heading,
      topicName: topicOf(s),
      difficulty: 2,
      caption: `Key points from ${s.locator} of ${opts.documentTitle}.`,
      payload: {
        headline: truncate(s.heading, 80),
        points: pts.slice(0, 4).map((p) => truncate(p, 110)),
        explanation: truncate(s.text.replace(/^• /gm, "- "), 900),
      } satisfies ConceptPayload,
      ...ref(s, pts[0]),
    });
    if (i < 2 && pts.length >= 3) {
      push({
        type: "reel",
        title: `In 30 seconds: ${truncate(s.heading, 60)}`,
        topicName: topicOf(s),
        difficulty: 1,
        caption: `Quick recap of ${s.locator}.`,
        payload: {
          scenes: [{ text: s.heading, emoji: "⚡" }, ...pts.slice(0, 5).map((p) => ({ text: truncate(p, 110) }))],
          summary: truncate(pts.join(" "), 300),
        } satisfies ReelPayload,
        ...ref(s, pts[0]),
      });
    }
  });

  // 4) Whole-document summary carousel
  // One prose sentence per section (tables and equations don't summarize well), spread evenly
  // across the document so a long guide's summary isn't just its first chapter.
  const summaryCandidates = sections
    .filter((s) => s.heading && s.text.length > 40 && normalizeTitle(s.heading) !== normalizeTitle(opts.documentTitle))
    .filter((s) => !/^(sources|references|bibliography|credits|acknowledg)/i.test(s.heading))
    .map((s) => ({ title: truncate(s.heading, 70), body: sentences(bodyText(s))[0] }))
    .filter((x): x is { title: string; body: string } => !!x.body)
    .map((x) => ({ title: x.title, body: truncate(x.body, 260) }));
  const SLIDES = 8;
  const summarySlides =
    summaryCandidates.length <= SLIDES
      ? summaryCandidates
      : Array.from({ length: SLIDES }, (_, k) => summaryCandidates[Math.round((k * (summaryCandidates.length - 1)) / (SLIDES - 1))]);
  if (summarySlides.length >= 3) {
    push({
      type: "carousel",
      title: `Summary: ${opts.documentTitle}`,
      topicName: fallbackTopic,
      difficulty: 1,
      caption: "Swipe through the big ideas. Each slide quotes your material.",
      payload: { slides: summarySlides } satisfies CarouselPayload,
      sectionId: sections[0]?.id ?? null,
      locator: sections[0]?.locator ?? null,
      excerpt: summarySlides[0].body,
    });
  }

  // Deduplicate near-identical items of the same type
  const unique: GeneratedItem[] = [];
  for (const it of items) {
    if (unique.some((u) => u.type === it.type && similarity(u.title + JSON.stringify(u.payload), it.title + JSON.stringify(it.payload)) > 0.85)) continue;
    unique.push(it);
  }
  const max = opts.maxItems ?? 60;
  // Interleave types so a truncated list stays varied.
  const bucketOf = (u: GeneratedItem) => (u.title.startsWith("Equation recall") ? "equation" : u.type);
  const spread = (list: GeneratedItem[]) => {
    const bySection = new Map<string, GeneratedItem[]>();
    list.forEach((u) => bySection.set(u.sectionId ?? "", [...(bySection.get(u.sectionId ?? "") ?? []), u]));
    const groups = [...bySection.values()];
    const out: GeneratedItem[] = [];
    for (let k = 0; out.length < list.length; k++) for (const g of groups) if (g[k]) out.push(g[k]);
    return out;
  };
  const byType = new Map<string, GeneratedItem[]>();
  unique.forEach((u) => byType.set(bucketOf(u), [...(byType.get(bucketOf(u)) ?? []), u]));
  for (const [k, list] of byType) byType.set(k, spread(list));
  const interleaved: GeneratedItem[] = [];
  while (interleaved.length < Math.min(max, unique.length)) {
    for (const list of byType.values()) {
      const next = list.shift();
      if (next) interleaved.push(next);
      if (interleaved.length >= max) break;
    }
  }
  opts.onProgress?.(0.9, `Prepared ${interleaved.length} items`);
  return {
    items: interleaved,
    stats: {
      engine: "offline",
      definitions: defs.length,
      equations: eqs.length,
      sections: sections.length,
      limitations:
        "Offline mode builds flashcards, fill-ins, matching questions, true/false, concept cards, reels and a summary directly from your text. Add an Anthropic API key for explanations, calculation problems and conceptual challenges.",
    },
  };
}

const GREEK: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", ζ: "\\zeta", η: "\\eta", θ: "\\theta",
  κ: "\\kappa", λ: "\\lambda", μ: "\\mu", ν: "\\nu", ξ: "\\xi", π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau",
  φ: "\\phi", χ: "\\chi", ψ: "\\psi", ω: "\\omega", Γ: "\\Gamma", Δ: "\\Delta", Θ: "\\Theta", Λ: "\\Lambda",
  Π: "\\Pi", Σ: "\\Sigma", Φ: "\\Phi", Ψ: "\\Psi", Ω: "\\Omega",
};
const ATOM_CHAR = /[A-Za-z0-9_.^α-ωΑ-Ω]/;

/** Index of the bracket matching the one at `i` (scanning in direction `dir`), or -1. */
function matchBracket(s: string, i: number, dir: 1 | -1): number {
  const open = dir === 1 ? s[i] : s[i] === ")" ? "(" : s[i] === "}" ? "{" : "[";
  const close = dir === 1 ? (s[i] === "(" ? ")" : s[i] === "{" ? "}" : "]") : s[i];
  let depth = 0;
  for (let j = i; j >= 0 && j < s.length; j += dir) {
    if (s[j] === (dir === 1 ? open : close)) depth++;
    else if (s[j] === (dir === 1 ? close : open)) depth--;
    if (depth === 0) return j;
  }
  return -1;
}

const unwrap = (s: string) => (s.startsWith("(") && matchBracket(s, 0, 1) === s.length - 1 ? s.slice(1, -1) : s);

/** Rewrites every a/b into \frac{a}{b}, where a and b are atoms or balanced (…) groups — "P/(4πr^2)" included. */
function fractions(input: string): string {
  let s = input;
  for (let guard = 0; guard < 20; guard++) {
    const i = s.indexOf("/");
    if (i < 0) break;
    // left operand
    let l = i - 1;
    if (s[l] === ")") {
      const o = matchBracket(s, l, -1);
      if (o < 0) break;
      l = o;
      while (l > 0 && /[A-Za-z√]/.test(s[l - 1])) l--; // "sin(x)/x", "√(a)/b"
    } else {
      while (l > 0 && ATOM_CHAR.test(s[l - 1])) l--;
      if (!ATOM_CHAR.test(s[l] ?? "")) break;
    }
    // right operand
    let r = i + 1;
    if (s[r] === "√") r++;
    if (s[r] === "(") {
      const c = matchBracket(s, r, 1);
      if (c < 0) break;
      r = c + 1;
    } else {
      while (r < s.length && ATOM_CHAR.test(s[r])) r++;
    }
    if (r === i + 1) break;
    s = `${s.slice(0, l)}\\frac{${unwrap(s.slice(l, i))}}{${unwrap(s.slice(i + 1, r))}}${s.slice(r)}`;
  }
  return s;
}

/** Light conversion of plain-text math ("I = (1/2) c ε0 E0^2", "S = (1/μ0) E × B") to KaTeX-friendly LaTeX. */
export function toLatex(eq: string): string {
  let s = eq.replace(/−/g, "-").replace(/²/g, "^2").replace(/³/g, "^3").replace(/≈/g, "\\approx ").replace(/±/g, "\\pm ");
  s = fractions(s);
  s = s.replace(/(?<![√A-Za-z])\((\\frac\{[^{}]*\}\{[^{}]*\})\)/g, "$1"); // "(\frac{1}{2})" → "\frac{1}{2}"
  // √(…) and √x
  for (let i = s.indexOf("√"); i >= 0; i = s.indexOf("√")) {
    if (s[i + 1] === "(") {
      const c = matchBracket(s, i + 1, 1);
      if (c < 0) break;
      s = `${s.slice(0, i)}\\sqrt{${s.slice(i + 2, c)}}${s.slice(c + 1)}`;
    } else {
      let r = i + 1;
      while (r < s.length && ATOM_CHAR.test(s[r])) r++;
      s = `${s.slice(0, i)}\\sqrt{${s.slice(i + 1, r)}}${s.slice(r)}`;
    }
  }
  return s
    .replace(/\^\(([^()]+)\)/g, "^{$1}")
    .replace(/(^|[^A-Za-z\\])([A-Za-zα-ωΑ-Ω])(\d+)(?![\d.])/g, "$1$2_{$3}") // E0 → E_{0}, μ0 → μ_{0}
    .replace(/×/g, "\\times ")
    .replace(/·/g, "\\cdot ")
    .replace(/\b(sin|cos|tan|ln|log|exp)\b/g, "\\$1 ")
    .replace(/[α-ωΑ-Ω]/g, (g) => (GREEK[g] ? `${GREEK[g]} ` : g))
    .replace(/\s+/g, " ")
    .trim();
}
