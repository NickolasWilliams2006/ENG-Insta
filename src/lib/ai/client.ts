import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";

/**
 * Claude integration. Configure with ANTHROPIC_API_KEY (see .env.example).
 * Without a key, every feature falls back to the offline engines and the UI says so.
 */

export const AI_MODEL = process.env.SYNAPSE_MODEL || "claude-opus-5-5";
type Effort = "low" | "medium" | "high" | "xhigh" | "max";
export const AI_EFFORT: Effort = (process.env.SYNAPSE_AI_EFFORT as Effort) || "medium";

// Server-side fallback: if a request is declined by a safety classifier, the API
// re-runs it on Anthropic's recommended fallback model instead of returning a refusal.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function aiAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export function aiStatus() {
  return {
    available: aiAvailable(),
    model: AI_MODEL,
    engine: aiAvailable() ? "claude" : "offline",
  } as const;
}

let client: Anthropic | null = null;
export function getClient(): Anthropic {
  if (!aiAvailable()) throw new AiUnavailableError();
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      // Deliberately not inheriting ANTHROPIC_BASE_URL from the shell; set this to use a gateway.
      baseURL: process.env.SYNAPSE_ANTHROPIC_BASE_URL || "https://api.anthropic.com",
      maxRetries: 2,
    });
  }
  return client;
}

export class AiUnavailableError extends Error {
  constructor() {
    super("AI features need ANTHROPIC_API_KEY to be configured on the server.");
  }
}

export class AiRefusalError extends Error {}

type MessageParam = Anthropic.Beta.BetaMessageParam;

interface CallOptions {
  system: string | Anthropic.Beta.BetaTextBlockParam[];
  messages: MessageParam[];
  maxTokens?: number;
  effort?: Effort;
}

/** One streamed request; returns the final text. Streaming avoids HTTP timeouts on long outputs. */
export async function complete(opts: CallOptions): Promise<string> {
  const stream = getClient().beta.messages.stream({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 32000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: opts.system,
    messages: opts.messages,
    output_config: { effort: opts.effort ?? AI_EFFORT },
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") {
    throw new AiRefusalError("The AI declined to process this content.");
  }
  return message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

/** Extracts the outermost JSON object from model text (tolerates code fences / prose). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object found in the response");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * Asks for JSON matching `schema`. Validates with zod and, if invalid, sends the
 * validation errors back for one repair round.
 */
export async function completeJson<T extends z.ZodType>(schema: T, opts: CallOptions): Promise<z.infer<T>> {
  const first = await complete(opts);
  const attempt = (text: string) => {
    try {
      const parsed = schema.safeParse(extractJson(text));
      return parsed.success
        ? { ok: true as const, data: parsed.data }
        : { ok: false as const, error: parsed.error.issues.slice(0, 12).map((i) => `${i.path.join(".")}: ${i.message}`).join("\n") };
    } catch (e) {
      return { ok: false as const, error: (e as Error).message };
    }
  };
  const r1 = attempt(first);
  if (r1.ok) return r1.data;
  const second = await complete({
    ...opts,
    messages: [
      ...opts.messages,
      { role: "assistant", content: first },
      {
        role: "user",
        content: `Your JSON did not match the required format:\n${r1.error}\n\nReturn the complete corrected JSON object only.`,
      },
    ],
  });
  const r2 = attempt(second);
  if (r2.ok) return r2.data;
  throw new Error(`AI returned invalid JSON: ${r2.error}`);
}

/** Streams assistant text deltas. */
export async function* streamText(opts: CallOptions): AsyncGenerator<string, { refused: boolean }> {
  const stream = getClient().beta.messages.stream({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: opts.system,
    messages: opts.messages,
    output_config: { effort: opts.effort ?? "low" },
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
  const final = await stream.finalMessage();
  return { refused: final.stop_reason === "refusal" };
}

/** Transcribes a photo of notes into text (Claude vision). */
export async function transcribeImage(data: Buffer, mediaType: "image/png" | "image/jpeg" | "image/webp"): Promise<string> {
  return complete({
    system:
      "You transcribe photos of study materials (handwritten or printed notes, whiteboards, textbook pages) into clean Markdown. Preserve headings, bullet structure, and equations (as LaTeX in $...$ / $$...$$). Do not add information that is not visible. Mark anything you cannot read as [illegible] and anything you are unsure about as [unclear: best guess].",
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: data.toString("base64") } },
          { type: "text", text: "Transcribe these notes. Use '## ' headings to separate distinct sections or pages." },
        ],
      },
    ],
    maxTokens: 16000,
    effort: "medium",
  });
}
