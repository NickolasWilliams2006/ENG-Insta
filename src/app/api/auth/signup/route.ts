import { z } from "zod";
import { eq, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/db/schema";
import { route, parseBody, ApiError, newId, rateLimit, clientIp } from "@/lib/api";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

const body = z.object({
  email: z.email().max(200).transform((s) => s.toLowerCase().trim()),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(24)
    .regex(/^[a-z0-9._]+$/i, "Use letters, numbers, dots and underscores only")
    .transform((s) => s.toLowerCase()),
  displayName: z.string().trim().min(1).max(60),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const POST = route(async (req) => {
  rateLimit(`signup:${clientIp(req)}`, 10, 60 * 60_000);
  const input = await parseBody(req, body);
  const taken = db
    .select({ email: schema.users.email, username: schema.users.username })
    .from(schema.users)
    .where(or(eq(schema.users.email, input.email), eq(schema.users.username, input.username)))
    .get();
  if (taken) throw new ApiError(409, taken.email === input.email ? "That email is already registered" : "That username is taken");
  const id = newId();
  db.insert(schema.users)
    .values({
      id,
      email: input.email,
      username: input.username,
      displayName: input.displayName,
      passwordHash: await hashPassword(input.password),
      avatarHue: Math.floor(Math.random() * 360),
      settings: DEFAULT_SETTINGS,
    })
    .run();
  await createSession(id);
  return { ok: true, next: "/onboarding" };
});
