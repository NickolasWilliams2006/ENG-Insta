import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { notify } from "@/lib/services/gamify";

const body = z.object({ on: z.boolean() });
type Ctx = { params: Promise<{ username: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { username } = await params;
  const target = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (!target) throw new ApiError(404, "User not found");
  if (target.id === user.id) throw new ApiError(400, "You can't follow yourself");
  const { on } = await parseBody(req, body);
  if (on) {
    const res = db.insert(schema.follows).values({ followerId: user.id, followingId: target.id }).onConflictDoNothing().run();
    if (res.changes) notify(target.id, "follow", { actorId: user.id });
  } else {
    db.delete(schema.follows).where(and(eq(schema.follows.followerId, user.id), eq(schema.follows.followingId, target.id))).run();
  }
  return { following: on };
});
