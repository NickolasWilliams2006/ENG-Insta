import { after } from "next/server";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError, rateLimit } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { aiAvailable } from "@/lib/ai/client";
import { createGenerationJob, runGenerationJob } from "@/lib/services/generation";

export const maxDuration = 800;

const body = z.object({
  engine: z.enum(["auto", "claude", "offline"]).default("auto"),
  focus: z.string().max(300).optional(),
  maxItems: z.number().int().min(5).max(80).optional(), // default scales with document length
});

type Ctx = { params: Promise<{ id: string }> };

/** Starts converting a document into draft posts. Drafts are private until the owner publishes them. */
export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  rateLimit(`generate:${user.id}`, 10, 60 * 60_000);
  const { id } = await params;
  const input = await parseBody(req, body);
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
  if (!doc || doc.ownerId !== user.id) throw new ApiError(404, "Document not found");
  if (doc.status !== "extracted") throw new ApiError(409, doc.status === "failed" ? doc.error ?? "Extraction failed" : "Still reading this document");
  const running = db
    .select({ id: schema.generationJobs.id })
    .from(schema.generationJobs)
    .where(and(eq(schema.generationJobs.documentId, id), inArray(schema.generationJobs.status, ["queued", "running"])))
    .get();
  if (running) return { jobId: running.id, engine: aiAvailable() ? "claude" : "offline", reused: true };
  if (input.engine === "claude" && !aiAvailable()) {
    throw new ApiError(400, "AI generation needs ANTHROPIC_API_KEY on the server. Use the offline generator instead.");
  }
  const engine = input.engine === "offline" ? "offline" : aiAvailable() ? "claude" : "offline";
  const jobId = createGenerationJob(user.id, id, engine);
  after(() => runGenerationJob(jobId, { focus: input.focus, maxItems: input.maxItems }));
  return { jobId, engine };
});
