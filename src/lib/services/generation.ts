import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { extractDocument, extractPlainText, ExtractionError } from "@/lib/ingest/extract";
import { readUpload, extOf } from "@/lib/storage";
import { indexSections } from "@/lib/search/fts";
import { aiAvailable, transcribeImage, AiRefusalError } from "@/lib/ai/client";
import { generateOffline } from "@/lib/generate/offline";
import { generateWithClaude, regenerateWithClaude } from "@/lib/generate/claude";
import type { GeneratedItem, SourceSection } from "@/lib/generate/types";
import { createPost, resolveTopic, reindexPost } from "./posts";
import { notify, awardBadge } from "./gamify";
import { newId } from "@/lib/api";
import { generateOffline as offlineForRegen } from "@/lib/generate/offline";
import type { PostType } from "@/lib/posts/schema";

/** Step 1: extract text sections from an uploaded document and index them for search. */
export async function processDocument(documentId: string): Promise<void> {
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, documentId)).get();
  if (!doc || !doc.storageKey) return;
  db.update(schema.documents).set({ status: "extracting", error: null }).where(eq(schema.documents.id, documentId)).run();
  try {
    const data = await readUpload(doc.storageKey);
    const ext = extOf(doc.filename);
    let result = await extractDocument(data, ext);
    if (result.needsVision) {
      if (!aiAvailable()) {
        throw new ExtractionError(
          result.note ??
            "Reading images of notes needs an AI vision model. Add ANTHROPIC_API_KEY on the server, or upload a PDF/PPTX/DOCX/TXT version.",
        );
      }
      if (!["png", "jpg", "jpeg", "webp"].includes(ext)) {
        throw new ExtractionError("This PDF appears to be scanned. Export the pages as images (PNG/JPG) to transcribe them.");
      }
      const media = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      const text = await transcribeImage(data, media);
      const parsed = extractPlainText(text);
      result = {
        sections: parsed.sections.map((s, i) => ({ ...s, locator: parsed.sections.length > 1 ? `Image · part ${i + 1}` : "Image" })),
        note: "Transcribed from an image with AI. Check [unclear] / [illegible] markers.",
      };
    }
    const rows = result.sections.map((s, i) => ({
      id: newId(),
      documentId,
      ordinal: i,
      locator: s.locator,
      heading: s.heading.slice(0, 200),
      text: s.text,
    }));
    db.transaction(() => {
      db.delete(schema.docSections).where(eq(schema.docSections.documentId, documentId)).run();
      if (rows.length) db.insert(schema.docSections).values(rows).run();
      db.update(schema.documents)
        .set({
          status: "extracted",
          sectionCount: rows.length,
          charCount: rows.reduce((a, r) => a + r.text.length, 0),
          extractionNote: result.note ?? null,
        })
        .where(eq(schema.documents.id, documentId))
        .run();
    });
    indexSections(doc, rows);
  } catch (e) {
    const msg = e instanceof ExtractionError || e instanceof AiRefusalError ? e.message : "We couldn't read this file.";
    if (!(e instanceof ExtractionError)) console.error("[extract]", e);
    db.update(schema.documents).set({ status: "failed", error: msg }).where(eq(schema.documents.id, documentId)).run();
  }
}

export function getSections(documentId: string): SourceSection[] {
  return db
    .select()
    .from(schema.docSections)
    .where(eq(schema.docSections.documentId, documentId))
    .orderBy(asc(schema.docSections.ordinal))
    .all();
}

export function createGenerationJob(userId: string, documentId: string, engine: "claude" | "offline", scope = "document"): string {
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, documentId)).get();
  if (!doc) throw new Error("Document not found");
  const id = newId();
  db.insert(schema.generationJobs)
    .values({ id, ownerId: userId, courseId: doc.courseId, documentId, engine, scope, status: "queued", message: "Queued" })
    .run();
  return id;
}

function setJob(jobId: string, values: Partial<typeof schema.generationJobs.$inferInsert>) {
  db.update(schema.generationJobs).set(values).where(eq(schema.generationJobs.id, jobId)).run();
}

/** Step 2: convert a document into draft posts (never auto-published). */
export async function runGenerationJob(jobId: string, opts: { focus?: string; maxItems?: number } = {}): Promise<void> {
  const job = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.id, jobId)).get();
  if (!job || !job.documentId) return;
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, job.documentId)).get();
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, job.courseId)).get();
  if (!doc || !course) return setJob(jobId, { status: "failed", error: "Document or course missing" });
  setJob(jobId, { status: "running", progress: 0.02, message: "Starting…" });
  try {
    const sections = getSections(doc.id);
    if (!sections.length) throw new Error("This document has no extracted text yet.");
    const existingTopics = db
      .select({ name: schema.topics.name })
      .from(schema.topics)
      .where(eq(schema.topics.courseId, course.id))
      .all()
      .map((t) => t.name);
    const genOpts = {
      documentTitle: doc.title,
      courseName: course.name,
      existingTopics,
      maxItems: opts.maxItems ?? Math.min(80, Math.max(45, sections.length)),
      focus: opts.focus,
      onProgress: (progress: number, message: string) => setJob(jobId, { progress, message }),
    };
    const useClaude = job.engine === "claude" && aiAvailable();
    const out = useClaude ? await generateWithClaude(sections, genOpts) : generateOffline(sections, genOpts);
    const origin = useClaude ? "ai" : "offline";
    const instructor = doc.instructorProvided;
    db.transaction(() => {
      for (const it of out.items) saveDraft(job.ownerId, course.id, doc.id, jobId, it, instructor ? "instructor" : origin);
    });
    setJob(jobId, {
      status: out.items.length ? "review" : "failed",
      progress: 1,
      itemCount: out.items.length,
      stats: out.stats,
      message: out.items.length ? `${out.items.length} posts ready for review` : "No suitable content found",
      error: out.items.length ? null : "We couldn't find enough structured content (definitions, equations, key points) in this document.",
      finishedAt: Date.now(),
      engine: useClaude ? "claude" : "offline",
    });
    notify(job.ownerId, "generation", { data: { jobId, documentTitle: doc.title, count: out.items.length } });
  } catch (e) {
    console.error("[generate]", e);
    setJob(jobId, {
      status: "failed",
      error: e instanceof AiRefusalError ? e.message : (e as Error).message || "Generation failed",
      finishedAt: Date.now(),
    });
  }
}

function saveDraft(
  ownerId: string,
  courseId: string,
  documentId: string,
  jobId: string,
  it: GeneratedItem,
  origin: "ai" | "offline" | "instructor",
) {
  const topicId = resolveTopic(courseId, it.topicName);
  return createPost({
    authorId: ownerId,
    courseId,
    topicId,
    type: it.type,
    title: it.title,
    caption: it.caption,
    payload: it.payload,
    difficulty: it.difficulty,
    tags: it.tags,
    status: "draft",
    visibility: "private",
    origin,
    sourceDocumentId: documentId,
    sourceSectionId: it.sectionId,
    sourceLocator: it.locator,
    sourceExcerpt: it.excerpt,
    sourceVerified: it.verified,
    uncertaintyNote: it.uncertainty,
    generationJobId: jobId,
  });
}

/** Publishes reviewed drafts. Visibility defaults to private ("only me" — added to my feed). */
export function publishDrafts(
  userId: string,
  postIds: string[],
  visibility: "private" | "followers" | "group" | "public",
  groupId?: string | null,
): number {
  if (!postIds.length) return 0;
  const res = db
    .update(schema.posts)
    .set({ status: "published", visibility, groupId: visibility === "group" ? (groupId ?? null) : null, updatedAt: Date.now() })
    .where(and(eq(schema.posts.authorId, userId), inArray(schema.posts.id, postIds)))
    .run();
  if (visibility !== "private" && res.changes > 0) awardBadge(userId, "creator");
  return res.changes;
}

/** Regenerates one draft from its source section (Claude if configured, else offline variant). */
export async function regenerateDraft(userId: string, postId: string, instruction?: string): Promise<{ ok: boolean; message?: string }> {
  const post = db.select().from(schema.posts).where(and(eq(schema.posts.id, postId), eq(schema.posts.authorId, userId))).get();
  if (!post || !post.sourceSectionId) return { ok: false, message: "This post has no source section to regenerate from." };
  const section = db.select().from(schema.docSections).where(eq(schema.docSections.id, post.sourceSectionId)).get();
  const doc = post.sourceDocumentId ? db.select().from(schema.documents).where(eq(schema.documents.id, post.sourceDocumentId)).get() : undefined;
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, post.courseId)).get();
  const topic = post.topicId ? db.select().from(schema.topics).where(eq(schema.topics.id, post.topicId)).get() : undefined;
  if (!section || !course) return { ok: false, message: "Source section not found." };
  let item: GeneratedItem | null = null;
  if (aiAvailable()) {
    item = await regenerateWithClaude(
      section,
      { type: post.type as PostType, title: post.title, payload: post.payload, topic: topic?.name ?? "" },
      instruction,
      { courseName: course.name, documentTitle: doc?.title ?? "" },
    );
  } else {
    // Offline: rebuild items from this one section and pick a different variant of the same type.
    const out = offlineForRegen([section], { documentTitle: doc?.title ?? "", courseName: course.name, existingTopics: topic ? [topic.name] : [] });
    item =
      out.items.find((i) => i.type === post.type && JSON.stringify(i.payload) !== JSON.stringify(post.payload)) ??
      out.items.find((i) => JSON.stringify(i.payload) !== JSON.stringify(post.payload)) ??
      null;
    if (!item) return { ok: false, message: "Offline mode couldn't find another variant in this section. Add an API key for AI regeneration, or edit the post manually." };
  }
  if (!item) return { ok: false, message: "Regeneration produced an invalid post. Try again." };
  db.update(schema.posts)
    .set({
      type: item.type,
      title: item.title,
      caption: item.caption,
      payload: item.payload as Record<string, unknown>,
      difficulty: item.difficulty,
      sourceExcerpt: item.excerpt,
      sourceVerified: item.verified,
      uncertaintyNote: item.uncertainty,
      updatedAt: Date.now(),
    })
    .where(eq(schema.posts.id, postId))
    .run();
  const updated = db.select().from(schema.posts).where(eq(schema.posts.id, postId)).get();
  if (updated) reindexPost(updated);
  return { ok: true };
}

export { generateOffline };
