import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";

const body = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().max(300).default(""),
  emoji: z.string().max(8).default("📚"),
  courseId: z.string().nullable().optional(),
});

function inviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  const id = newId();
  let code = inviteCode();
  while (db.select().from(schema.studyGroups).where(eq(schema.studyGroups.inviteCode, code)).get()) code = inviteCode();
  db.transaction(() => {
    db.insert(schema.studyGroups).values({ id, ownerId: user.id, name: input.name, description: input.description, emoji: input.emoji, courseId: input.courseId ?? null, inviteCode: code }).run();
    db.insert(schema.groupMembers).values({ groupId: id, userId: user.id, role: "owner" }).run();
  });
  return { groupId: id, inviteCode: code };
});
