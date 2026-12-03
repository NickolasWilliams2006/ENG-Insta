import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadOwnPost, loadViewablePost } from "@/lib/services/access";
import { loadPostViews } from "@/lib/posts/view";
import { POST_TYPES, validatePayload, VISIBILITIES } from "@/lib/posts/schema";
import { reindexPost } from "@/lib/services/posts";
import { removePostIndex } from "@/lib/search/fts";
import { itemRatingForDifficulty } from "@/lib/learning/elo";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const post = loadViewablePost(id, user.id);
  return { post: loadPostViews([post], user.id)[0] };
});

const patch = z.object({
  type: z.enum(POST_TYPES).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  caption: z.string().max(2000).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  difficulty: z.number().int().min(1).max(5).optional(),
  topicId: z.string().nullable().optional(),
  visibility: z.enum(VISIBILITIES).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export const PATCH = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const post = loadOwnPost(id, user.id);
  const input = await parseBody(req, patch);
  const type = input.type ?? post.type;
  const values: Partial<typeof schema.posts.$inferInsert> = { updatedAt: Date.now() };
  if (input.payload || input.type) {
    const v = validatePayload(type as (typeof POST_TYPES)[number], input.payload ?? post.payload);
    if (!v.ok) throw new ApiError(400, v.error);
    values.payload = v.payload as Record<string, unknown>;
    values.type = type;
  }
  if (input.title) values.title = input.title;
  if (input.caption !== undefined) values.caption = input.caption;
  if (input.difficulty) {
    values.difficulty = input.difficulty;
    values.itemRating = itemRatingForDifficulty(input.difficulty);
  }
  if (input.topicId !== undefined) {
    if (input.topicId) {
      const t = db.select().from(schema.topics).where(eq(schema.topics.id, input.topicId)).get();
      if (!t || t.courseId !== post.courseId) throw new ApiError(400, "Topic must belong to the post's course");
    }
    values.topicId = input.topicId;
  }
  if (input.visibility) values.visibility = input.visibility;
  if (input.status) values.status = input.status;
  // Editing content by hand means the human has reviewed it.
  if (input.payload) values.uncertaintyNote = null;
  db.update(schema.posts).set(values).where(eq(schema.posts.id, id)).run();
  const updated = db.select().from(schema.posts).where(eq(schema.posts.id, id)).get()!;
  reindexPost(updated);
  return { post: loadPostViews([updated], user.id)[0] };
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  loadOwnPost(id, user.id);
  db.delete(schema.posts).where(eq(schema.posts.id, id)).run();
  removePostIndex(id);
  return { ok: true };
});
