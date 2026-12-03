import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { publishDrafts } from "@/lib/services/generation";

const body = z.object({
  postIds: z.array(z.string()).min(1).max(200),
  visibility: z.enum(["private", "followers", "group", "public"]).default("private"),
  groupId: z.string().nullable().optional(),
  jobId: z.string().optional(),
});

/** Publishes reviewed drafts. "private" means they enter only the owner's own feed. */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  if (input.visibility === "group") {
    if (!input.groupId) throw new ApiError(400, "Choose a group");
    const member = db
      .select()
      .from(schema.groupMembers)
      .where(and(eq(schema.groupMembers.groupId, input.groupId), eq(schema.groupMembers.userId, user.id)))
      .get();
    if (!member) throw new ApiError(403, "You're not in that group");
  }
  if (input.visibility === "public" || input.visibility === "followers") {
    // Documents are never published, only the posts the user reviewed. Block sharing from instructor files.
    const fromInstructor = db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(and(inArray(schema.posts.id, input.postIds), eq(schema.posts.origin, "instructor")))
      .all();
    if (fromInstructor.length) {
      throw new ApiError(400, "Posts generated from instructor-provided files can only be kept private or shared with a study group.");
    }
  }
  const count = publishDrafts(user.id, input.postIds, input.visibility, input.groupId);
  if (input.jobId) {
    const remaining = db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(and(eq(schema.posts.generationJobId, input.jobId), eq(schema.posts.status, "draft")))
      .get();
    if (!remaining) {
      db.update(schema.generationJobs)
        .set({ status: "completed" })
        .where(and(eq(schema.generationJobs.id, input.jobId), eq(schema.generationJobs.ownerId, user.id)))
        .run();
    }
  }
  return { published: count };
});
