import "server-only";
import { z } from "zod";
import { evaluate } from "mathjs";
import { completeJson } from "@/lib/ai/client";
import { PAYLOAD_SCHEMAS, validatePayload, type PostType, type NumericPayload } from "@/lib/posts/schema";
import type { GeneratedItem, GenerationOptions, GenerationOutput, SourceSection } from "./types";
import { quoteAppearsIn, similarity } from "./verify";

/**
 * Lecture-to-feed conversion with Claude, in two phases:
 *   1. PLAN  — read the whole document, identify the important concepts, the topics they
 *              belong to, and which sections support them; decide how many items each deserves.
 *   2. WRITE — generate items for small batches of concepts in parallel, giving the model
 *              only the cited sections so it stays grounded.
 * Every item must quote verbatim evidence from its cited section; the quote is verified
 * server-side and unverifiable items are flagged for review. Numeric answers are
 * re-computed from a model-provided expression.
 */

const GENERATED_TYPES = [
  "concept",
  "equation",
  "mcq",
  "truefalse",
  "fillblank",
  "numeric",
  "flashcard",
  "mistake",
  "carousel",
  "reel",
  "diagram",
  "challenge",
] as const satisfies readonly PostType[];

const planSchema = z.object({
  topics: z.array(z.object({ name: z.string(), description: z.string().default("") })).min(1),
  concepts: z
    .array(
      z.object({
        name: z.string(),
        topic: z.string(),
        sections: z.array(z.string()).min(1),
        importance: z.number().int().min(1).max(3),
        suggested_types: z.array(z.string()).default([]),
      }),
    )
    .min(1),
  ambiguities: z.array(z.string()).default([]),
});

const itemSchema = z.object({
  type: z.enum(GENERATED_TYPES),
  title: z.string().min(1),
  topic: z.string().min(1),
  difficulty: z.number().int().min(1).max(5),
  caption: z.string().default(""),
  section: z.string(),
  evidence: z.string(),
  uncertainty: z.string().nullable().optional(),
  answer_expression: z.string().nullable().optional(),
  payload: z.record(z.string(), z.unknown()),
});
const batchSchema = z.object({ items: z.array(itemSchema) });

function payloadSpec(): string {
  return GENERATED_TYPES.map((t) => {
    const schema = z.toJSONSchema(PAYLOAD_SCHEMAS[t] as z.ZodType, { unrepresentable: "any" });
    return `- ${t}: ${JSON.stringify(schema)}`;
  }).join("\n");
}

const SYSTEM = `You are an expert instructional designer and subject tutor. You turn a student's own course materials into short, engaging, social-media-style study posts (like Instagram/TikTok, but every post teaches or tests something real).

GROUNDING RULES (most important):
- Use ONLY the information in the provided source sections. Do not add outside facts, formulas, values, or claims the source doesn't support.
- Every item cites exactly one section id (e.g. "S7") and includes "evidence": a quote of 8–30 words copied character-for-character from that section.
- If the source is ambiguous, incomplete, or seems to contain an error relevant to an item, put a short note in "uncertainty" (otherwise null). Never present a guess as fact; prefer skipping the item.
- Calculation problems may use new practice numbers, but the method and relationships must come from the source. For every numeric item provide "answer_expression": a mathjs expression that computes payload.answer from the given numbers (e.g. "0.5*1.225*60^2*16*0.9"). Make sure the answer is right.

QUALITY RULES:
- One idea per post. Short, punchy, accurate. Use Markdown with $...$ inline math and $$...$$ display math. Equation "latex" and variable "symbol" fields are raw LaTeX without $ delimiters.
- Vary formats: explanations (concept, equation, mistake, carousel, reel, diagram) AND active recall (mcq, truefalse, fillblank, numeric, flashcard, challenge). Prefer questions that test understanding over trivia.
- MCQs: plausible distractors based on real misconceptions; optionExplanations for every option; vary the correct position.
- fillblank text contains exactly one "____".
- Difficulty 1 (basic recall) … 5 (multi-step / transfer). Captions: 1–2 friendly sentences, optionally an emoji and a hashtag.
- Do not create repetitive or filler items to hit a number.

PAYLOAD SCHEMAS (payload must match the schema for its type):
${payloadSpec()}

Respond with a single JSON object and nothing else.`;

function sectionBlock(s: SourceSection, idx: number): string {
  return `[S${idx}] (${s.locator}) ${s.heading}\n${s.text}`;
}

async function pool<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i], i);
      }
    }),
  );
  return results;
}

const MAX_DOC_CHARS = 400_000;

export async function generateWithClaude(sections: SourceSection[], opts: GenerationOptions): Promise<GenerationOutput> {
  const indexed = sections.map((s, i) => ({ s, id: `S${i + 1}` }));
  const idMap = new Map(indexed.map((x) => [x.id, x.s]));
  let docText = indexed.map((x, i) => sectionBlock(x.s, i + 1)).join("\n\n");
  let truncated = false;
  if (docText.length > MAX_DOC_CHARS) {
    docText = docText.slice(0, MAX_DOC_CHARS);
    truncated = true;
  }
  const totalWords = sections.reduce((a, s) => a + s.text.split(/\s+/).length, 0);
  const target = Math.max(6, Math.min(opts.maxItems ?? 60, Math.round(totalWords / 110)));

  opts.onProgress?.(0.08, "Reading your material and mapping the key concepts…");
  const plan = await completeJson(planSchema, {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Course: ${opts.courseName}\nDocument: ${opts.documentTitle}\nExisting course topics (reuse these names when they fit): ${opts.existingTopics.join("; ") || "none"}\n${opts.focus ? `Student request: ${opts.focus}\n` : ""}
SOURCE SECTIONS:
${docText}

TASK (planning only): Identify the important concepts in this material that a student must learn for an exam. Group them into 2–8 topics. For each concept list the section ids that support it, an importance (1–3), and suggested post types. Aim for roughly ${target} total posts across all concepts (importance 3 ≈ 3–4 posts, 2 ≈ 2, 1 ≈ 1) — fewer if the material is thin. List any ambiguities or apparent errors in the source.

Return: {"topics":[{"name","description"}],"concepts":[{"name","topic","sections":["S1"],"importance":2,"suggested_types":["concept","mcq"]}],"ambiguities":[]}`,
      },
    ],
    maxTokens: 16000,
  });

  // Batch concepts so each WRITE call sees a focused set of sections.
  const batches: (typeof plan.concepts)[] = [];
  for (let i = 0; i < plan.concepts.length; i += 5) batches.push(plan.concepts.slice(i, i + 5));
  let done = 0;
  opts.onProgress?.(0.2, `Found ${plan.concepts.length} concepts across ${plan.topics.length} topics. Writing posts…`);

  const raw = await pool(batches, 3, async (batch) => {
    const ids = [...new Set(batch.flatMap((c) => c.sections))].filter((id) => idMap.has(id));
    const context = ids.map((id) => `[${id}] (${idMap.get(id)!.locator}) ${idMap.get(id)!.heading}\n${idMap.get(id)!.text}`).join("\n\n");
    const wanted = batch.reduce((a, c) => a + (c.importance === 3 ? 4 : c.importance === 2 ? 2 : 1), 0);
    const result = await completeJson(batchSchema, {
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Course: ${opts.courseName}\nDocument: ${opts.documentTitle}\nTopics: ${plan.topics.map((t) => t.name).join("; ")}
SOURCE SECTIONS:
${context}

Write about ${wanted} posts covering these concepts (use the topic names given):
${batch.map((c) => `- ${c.name} [topic: ${c.topic}; sections: ${c.sections.join(", ")}; importance ${c.importance}; suggested: ${c.suggested_types.join(", ")}]`).join("\n")}

Return {"items":[{"type","title","topic","difficulty","caption","section":"S#","evidence":"exact quote","uncertainty":null,"answer_expression":null,"payload":{...}}]}`,
        },
      ],
      maxTokens: 32000,
    }).catch((e: Error) => ({ items: [], error: e.message }) as { items: z.infer<typeof itemSchema>[]; error?: string });
    done++;
    opts.onProgress?.(0.2 + 0.7 * (done / batches.length), `Wrote posts for ${done} of ${batches.length} concept groups…`);
    return result;
  });

  const items: GeneratedItem[] = [];
  let invalid = 0;
  let unverified = 0;
  let arithmeticFlags = 0;
  const failedBatches = raw.filter((r) => "error" in r && r.error).length;
  for (const r of raw) {
    for (const it of r.items) {
      const v = validatePayload(it.type, it.payload);
      if (!v.ok) {
        invalid++;
        continue;
      }
      const section = idMap.get(it.section);
      const verified = !!section && quoteAppearsIn(it.evidence, section.text);
      const notes: string[] = [];
      if (it.uncertainty) notes.push(it.uncertainty);
      if (!verified) {
        unverified++;
        notes.push(`Couldn't find the quoted evidence in ${section?.locator ?? "the cited section"} — double-check this against your notes before publishing.`);
      }
      if (it.type === "numeric") {
        const p = v.payload as NumericPayload;
        const check = checkArithmetic(p, it.answer_expression ?? null);
        if (check) {
          arithmeticFlags++;
          notes.push(check);
        }
      }
      items.push({
        type: it.type,
        title: it.title,
        topicName: it.topic,
        difficulty: it.difficulty,
        caption: it.caption,
        payload: v.payload,
        sectionId: section?.id ?? null,
        locator: section?.locator ?? null,
        excerpt: it.evidence,
        verified,
        uncertainty: notes.length ? notes.join(" ") : null,
        tags: [],
      });
    }
  }
  // Drop near-duplicates.
  const unique: GeneratedItem[] = [];
  for (const it of items) {
    if (unique.some((u) => u.type === it.type && similarity(u.title + JSON.stringify(u.payload), it.title + JSON.stringify(it.payload)) > 0.8)) continue;
    unique.push(it);
  }
  return {
    items: unique,
    stats: {
      engine: "claude",
      topics: plan.topics,
      concepts: plan.concepts.length,
      ambiguities: plan.ambiguities,
      invalidDropped: invalid,
      unverifiedEvidence: unverified,
      arithmeticFlags,
      failedBatches,
      truncated,
    },
  };
}

/** Recomputes a numeric answer from the model's expression; returns a warning if they disagree. */
export function checkArithmetic(p: NumericPayload, expression: string | null): string | null {
  if (!expression) return "No verification expression was provided for this calculation — check the answer.";
  try {
    const value = evaluate(expression);
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return "The answer couldn't be independently verified.";
    const tol = Math.max(p.tolerance ?? 0.02, 0.005);
    const ok = p.answer === 0 ? Math.abs(n) < 1e-9 : Math.abs(n - p.answer) <= tol * Math.abs(p.answer);
    return ok ? null : `Arithmetic check failed: recomputing gives ${Number(n.toPrecision(5))}, but the stated answer is ${p.answer}.`;
  } catch {
    return "The answer couldn't be independently verified.";
  }
}

const regenSchema = z.object({ item: itemSchema });

/** Regenerates a single item from its source section, optionally following a user instruction. */
export async function regenerateWithClaude(
  section: SourceSection,
  current: { type: PostType; title: string; payload: unknown; topic: string },
  instruction: string | undefined,
  opts: { courseName: string; documentTitle: string },
): Promise<GeneratedItem | null> {
  const r = await completeJson(regenSchema, {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Course: ${opts.courseName}\nDocument: ${opts.documentTitle}\nSOURCE SECTION:\n[S1] (${section.locator}) ${section.heading}\n${section.text}

Here is an existing post the student wants regenerated:
${JSON.stringify(current)}
${instruction ? `Student instruction: ${instruction}` : "Make it clearer and more engaging while staying accurate."}
Keep the type "${current.type}" unless the instruction asks for a different type. Return {"item":{...}} with section "S1".`,
      },
    ],
    maxTokens: 8000,
  });
  const it = r.item;
  const v = validatePayload(it.type, it.payload);
  if (!v.ok) return null;
  const verified = quoteAppearsIn(it.evidence, section.text);
  const notes = [it.uncertainty, verified ? null : `Couldn't find the quoted evidence in ${section.locator}.`].filter(Boolean);
  if (it.type === "numeric") {
    const check = checkArithmetic(v.payload as NumericPayload, it.answer_expression ?? null);
    if (check) notes.push(check);
  }
  return {
    type: it.type,
    title: it.title,
    topicName: it.topic || current.topic,
    difficulty: it.difficulty,
    caption: it.caption,
    payload: v.payload,
    sectionId: section.id,
    locator: section.locator,
    excerpt: it.evidence,
    verified,
    uncertainty: notes.length ? notes.join(" ") : null,
    tags: [],
  };
}
