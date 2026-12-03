import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { notify } from "@/lib/services/gamify";

const body = z.object({ code: z.string().trim().min(4).max(12) });

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const { code } = await parseBody(req, body);
  const group = db.select().from(schema.studyGroups).where(eq(schema.studyGroups.inviteCode, code.toUpperCase())).get();
  if (!group) throw new ApiError(404, "No group with that invite code");
  const res = db.insert(schema.groupMembers).values({ groupId: group.id, userId: user.id }).onConflictDoNothing().run();
  if (res.changes) notify(group.ownerId, "group", { actorId: user.id, data: { groupId: group.id, groupName: group.name } });
  return { groupId: group.id };
});
