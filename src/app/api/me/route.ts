import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser, destroySession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { deleteUpload } from "@/lib/storage";
import { removeDocumentIndex, removePostIndex } from "@/lib/search/fts";

const patch = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(300).optional(),
  school: z.string().max(80).optional(),
  avatarHue: z.number().int().min(0).max(359).optional(),
  settings: z
    .object({
      dailyGoal: z.number().int().min(5).max(200),
      sessionMinutes: z.number().int().min(5).max(120),
      breakMinutes: z.number().int().min(1).max(30),
      breakReminders: z.boolean(),
      defaultVisibility: z.enum(["private", "followers", "public"]),
      showReasons: z.boolean(),
      narration: z.boolean(),
    })
    .partial()
    .optional(),
});

export const PATCH = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, patch);
  const { settings, ...profile } = input;
  db.update(schema.users)
    .set({ ...profile, ...(settings ? { settings: { ...user.settings, ...settings } } : {}) })
    .where(eq(schema.users.id, user.id))
    .run();
  return { ok: true };
});

/** Permanently deletes the account and every uploaded file. Requires the password. */
export const DELETE = route(async (req) => {
  const user = await requireApiUser();
  const { password } = await parseBody(req, z.object({ password: z.string() }));
  if (!(await verifyPassword(password, user.passwordHash))) throw new ApiError(403, "Wrong password");
  const docs = db.select().from(schema.documents).where(eq(schema.documents.ownerId, user.id)).all();
  const posts = db.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.authorId, user.id)).all();
  for (const d of docs) {
    removeDocumentIndex(d.id);
    if (d.storageKey) await deleteUpload(d.storageKey).catch(() => {});
  }
  for (const p of posts) removePostIndex(p.id);
  db.delete(schema.users).where(eq(schema.users.id, user.id)).run();
  await destroySession();
  return { ok: true };
});
