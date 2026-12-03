import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { POST_TYPES, validatePayload, type PostType } from "@/lib/posts/schema";
import { createPost } from "@/lib/services/posts";
import { loadOwnCourseOrEnrolled } from "@/lib/services/access";
import { loadPostViews } from "@/lib/posts/view";
import { awardBadge } from "@/lib/services/gamify";

const body = z.object({
  courseId: z.string(),
  topicId: z.string().nullable().optional(),
  type: z.enum(POST_TYPES),
  title: z.string().trim().min(1).max(200),
  caption: z.string().max(2000).default(""),
  payload: z.record(z.string(), z.unknown()),
  difficulty: z.number().int().min(1).max(5).default(3),
  visibility: z.enum(["private", "followers", "group", "public"]).default("private"),
  groupId: z.string().nullable().optional(),
  tags: z.array(z.string().max(40)).max(8).default([]),
});

/** Creates a hand-written post (published immediately, visibility chosen by the author). */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  if (input.type === "video") throw new ApiError(400, "Video posts aren't supported from the composer yet");
  const v = validatePayload(input.type as PostType, input.payload);
  if (!v.ok) throw new ApiError(400, v.error);
  if (input.type === "diagram" && (v.payload as { kind: string }).kind === "svg") {
    throw new ApiError(400, "Custom SVG diagrams aren't allowed; use a plot, flow, or comparison diagram");
  }
  loadOwnCourseOrEnrolled(input.courseId, user.id);
  if (input.topicId) {
    const t = db.select().from(schema.topics).where(eq(schema.topics.id, input.topicId)).get();
    if (!t || t.courseId !== input.courseId) throw new ApiError(400, "Topic must belong to the course");
  }
  if (input.visibility === "group") {
    if (!input.groupId) throw new ApiError(400, "Choose a group");
    const m = db.select().from(schema.groupMembers).where(eq(schema.groupMembers.groupId, input.groupId)).all();
    if (!m.some((r) => r.userId === user.id)) throw new ApiError(403, "You're not in that group");
  }
  const id = createPost({
    authorId: user.id,
    courseId: input.courseId,
    topicId: input.topicId ?? null,
    type: input.type as PostType,
    title: input.title,
    caption: input.caption,
    payload: v.payload,
    difficulty: input.difficulty,
    tags: input.tags,
    status: "published",
    visibility: input.visibility,
    groupId: input.visibility === "group" ? input.groupId : null,
    origin: "user",
  });
  if (input.visibility !== "private") awardBadge(user.id, "creator");
  return { post: loadPostViews([id], user.id)[0] };
});
