import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";

const body = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().max(300).default(""),
  visibility: z.enum(["private", "group", "public"]).default("private"),
  groupId: z.string().nullable().optional(),
  courseId: z.string().nullable().optional(),
  postIds: z.array(z.string()).max(200).default([]),
});

/** Creates a deck (a shareable collection of posts). */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  if (input.visibility === "group") {
    if (!input.groupId) throw new ApiError(400, "Choose a group");
    const m = db.select().from(schema.groupMembers).where(and(eq(schema.groupMembers.groupId, input.groupId), eq(schema.groupMembers.userId, user.id))).get();
    if (!m) throw new ApiError(403, "You're not in that group");
  }
  for (const pid of input.postIds) loadViewablePost(pid, user.id);
  const id = newId();
  db.transaction(() => {
    db.insert(schema.decks).values({ id, ownerId: user.id, title: input.title, description: input.description, visibility: input.visibility, groupId: input.visibility === "group" ? input.groupId : null, courseId: input.courseId ?? null }).run();
    for (const pid of input.postIds) db.insert(schema.deckItems).values({ deckId: id, postId: pid }).onConflictDoNothing().run();
  });
  return { deckId: id };
});
