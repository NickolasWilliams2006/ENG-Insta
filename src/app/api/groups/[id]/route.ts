import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";

type Ctx = { params: Promise<{ id: string }> };

/** Leave a group (the owner deleting it removes it for everyone). */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const group = db.select().from(schema.studyGroups).where(eq(schema.studyGroups.id, id)).get();
  if (group?.ownerId === user.id) {
    db.delete(schema.studyGroups).where(eq(schema.studyGroups.id, id)).run();
    return { deleted: true };
  }
  db.delete(schema.groupMembers).where(and(eq(schema.groupMembers.groupId, id), eq(schema.groupMembers.userId, user.id))).run();
  return { left: true };
});
