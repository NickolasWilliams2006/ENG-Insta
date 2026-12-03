import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { getThread } from "@/lib/services/assistant";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const t = getThread(user.id, id);
  if (!t) throw new ApiError(404, "Conversation not found");
  return t;
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  db.delete(schema.assistantThreads).where(and(eq(schema.assistantThreads.id, id), eq(schema.assistantThreads.userId, user.id))).run();
  return { ok: true };
});
