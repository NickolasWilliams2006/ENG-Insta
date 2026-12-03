import { z } from "zod";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";
import { notify, awardBadge } from "@/lib/services/gamify";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  loadViewablePost(id, user.id);
  const rows = db
    .select({
      id: schema.comments.id,
      body: schema.comments.body,
      createdAt: schema.comments.createdAt,
      user: {
        id: schema.users.id,
        username: schema.users.username,
        displayName: schema.users.displayName,
        avatarHue: schema.users.avatarHue,
        isOfficial: schema.users.isOfficial,
      },
    })
    .from(schema.comments)
    .innerJoin(schema.users, eq(schema.users.id, schema.comments.userId))
    .where(eq(schema.comments.postId, id))
    .orderBy(asc(schema.comments.createdAt))
    .all();
  return { comments: rows };
});

const body = z.object({ body: z.string().trim().min(1).max(1000) });

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const post = loadViewablePost(id, user.id);
  const input = await parseBody(req, body);
  const commentId = newId();
  db.insert(schema.comments).values({ id: commentId, postId: post.id, userId: user.id, body: input.body }).run();
  db.update(schema.posts).set({ commentCount: sql`${schema.posts.commentCount} + 1` }).where(eq(schema.posts.id, post.id)).run();
  notify(post.authorId, "comment", { actorId: user.id, postId: post.id, data: { text: input.body.slice(0, 120) } });
  awardBadge(user.id, "helper");
  return {
    comment: {
      id: commentId,
      body: input.body,
      createdAt: Date.now(),
      user: { id: user.id, username: user.username, displayName: user.displayName, avatarHue: user.avatarHue, isOfficial: user.isOfficial },
    },
  };
});
