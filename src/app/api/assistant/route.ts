import { z } from "zod";
import { requireApiUser } from "@/lib/auth/session";
import { ApiError, rateLimit } from "@/lib/api";
import { assistantTurn, listThreads } from "@/lib/services/assistant";
import { aiStatus } from "@/lib/ai/client";

export const maxDuration = 300;

const body = z.object({
  threadId: z.string().nullable().optional(),
  message: z.string().trim().min(1).max(4000),
  courseId: z.string().nullable().optional(),
  mode: z.enum(["ask", "hint", "explain", "plan"]).optional(),
  tzOffset: z.number().int().min(-900).max(900).default(0),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    return Response.json({ threads: listThreads(user.id), ai: aiStatus() });
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 500;
    return Response.json({ error: e instanceof ApiError ? e.message : "Server error" }, { status });
  }
}

/** Streams an assistant reply as NDJSON: a meta line (thread, citations), text deltas, then done. */
export async function POST(req: Request) {
  let user;
  try {
    user = await requireApiUser();
  } catch {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  try {
    rateLimit(`assistant:${user.id}`, 30, 10 * 60_000);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 429 });
  }
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const turn = assistantTurn(user.id, parsed.data);
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      send({ type: "meta", threadId: turn.threadId, engine: turn.engine, citations: turn.citations, relatedPosts: turn.relatedPosts });
      for await (const text of turn.stream) send({ type: "delta", text });
      send({ type: "done" });
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
