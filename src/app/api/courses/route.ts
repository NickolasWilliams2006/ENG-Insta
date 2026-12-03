import { z } from "zod";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { resolveTopic } from "@/lib/services/posts";

const body = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().max(20).default(""),
  subject: z.string().trim().max(40).default("general"),
  emoji: z.string().max(8).default("📘"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#7c3aed"),
  description: z.string().max(400).default(""),
  topics: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
});

/** Creates a private course workspace owned by the user. */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, body);
  const id = newId();
  db.transaction(() => {
    db.insert(schema.courses)
      .values({ id, ownerId: user.id, name: input.name, code: input.code, subject: input.subject, emoji: input.emoji, color: input.color, description: input.description, visibility: "private" })
      .run();
    db.insert(schema.enrollments).values({ userId: user.id, courseId: id }).run();
  });
  for (const t of input.topics) resolveTopic(id, t);
  return { courseId: id };
});
