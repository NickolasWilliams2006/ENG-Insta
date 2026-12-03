import { z } from "zod";
import { and, eq, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";
import { canView, viewerGraph } from "@/lib/posts/view";
import { notify, awardBadge } from "@/lib/services/gamify";
import { QUESTION_TYPES } from "@/lib/posts/schema";

const body = z.object({ postId: z.string(), toUsername: z.string(), message: z.string().max(200).default("") });

/** Challenges a friend (someone you follow or who follows you) to answer a question post. */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  const post = loadViewablePost(input.postId, user.id);
  if (!(QUESTION_TYPES as readonly string[]).includes(post.type)) throw new ApiError(400, "Only question posts can be sent as challenges");
  const target = db.select().from(schema.users).where(eq(schema.users.username, input.toUsername)).get();
  if (!target || target.id === user.id) throw new ApiError(404, "User not found");
  const linked = db
    .select()
    .from(schema.follows)
    .where(
      or(
        and(eq(schema.follows.followerId, user.id), eq(schema.follows.followingId, target.id)),
        and(eq(schema.follows.followerId, target.id), eq(schema.follows.followingId, user.id)),
      ),
    )
    .get();
  if (!linked) throw new ApiError(403, "You can only challenge people you follow or who follow you");
  const g = viewerGraph(target.id);
  if (!canView(post, target.id, g.following, g.groups)) throw new ApiError(400, `@${target.username} can't see this post (it isn't shared with them)`);
  const lastMine = db
    .select({ correct: schema.attempts.correct })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, user.id), eq(schema.attempts.postId, post.id)))
    .get();
  const id = newId();
  db.insert(schema.challenges)
    .values({ id, fromUserId: user.id, toUserId: target.id, postId: post.id, message: input.message, fromCorrect: lastMine?.correct ?? null })
    .run();
  notify(target.id, "challenge", { actorId: user.id, postId: post.id, data: { challengeId: id, message: input.message } });
  awardBadge(user.id, "challenger");
  return { challengeId: id };
});
