import { z } from "zod";
import { eq, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";

const body = z.object({
  identifier: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(200),
});

// Simple in-memory throttle against password guessing (per identifier).
const failures = new Map<string, { n: number; until: number }>();

export const POST = route(async (req) => {
  const { identifier, password } = await parseBody(req, body);
  const key = identifier.toLowerCase();
  const f = failures.get(key);
  if (f && f.until > Date.now()) throw new ApiError(429, "Too many attempts — try again in a minute.");
  const user = db
    .select()
    .from(schema.users)
    .where(or(eq(schema.users.email, key), eq(schema.users.username, key)))
    .get();
  const ok = user && !user.isSample ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) {
    const n = (f?.n ?? 0) + 1;
    failures.set(key, { n, until: n >= 5 ? Date.now() + 60_000 : 0 });
    throw new ApiError(401, "Incorrect email/username or password");
  }
  failures.delete(key);
  await createSession(user.id);
  return { ok: true };
});

export const DELETE = route(async () => {
  await destroySession();
  return { ok: true };
});
