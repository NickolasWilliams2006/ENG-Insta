import { eq, inArray, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";

/** People you can challenge (follow either way), your decks and your groups — for the share sheet. */
export const GET = route(async () => {
  const user = await requireApiUser();
  const links = db
    .select()
    .from(schema.follows)
    .where(or(eq(schema.follows.followerId, user.id), eq(schema.follows.followingId, user.id)))
    .all();
  const ids = [...new Set(links.map((l) => (l.followerId === user.id ? l.followingId : l.followerId)))];
  const friends = ids.length
    ? db
        .select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, avatarHue: schema.users.avatarHue, isOfficial: schema.users.isOfficial })
        .from(schema.users)
        .where(inArray(schema.users.id, ids))
        .all()
        .filter((u) => !u.isOfficial)
    : [];
  const decks = db.select().from(schema.decks).where(eq(schema.decks.ownerId, user.id)).all();
  const groups = db
    .select({ id: schema.studyGroups.id, name: schema.studyGroups.name, emoji: schema.studyGroups.emoji })
    .from(schema.groupMembers)
    .innerJoin(schema.studyGroups, eq(schema.studyGroups.id, schema.groupMembers.groupId))
    .where(eq(schema.groupMembers.userId, user.id))
    .all();
  return { friends, decks, groups };
});
