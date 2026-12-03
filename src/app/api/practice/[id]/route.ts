import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { redactItem } from "@/lib/services/practice";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const pe = db.select().from(schema.practiceExams).where(and(eq(schema.practiceExams.id, id), eq(schema.practiceExams.userId, user.id))).get();
  if (!pe) throw new ApiError(404, "Practice exam not found");
  if (pe.status === "ready" && !pe.startedAt) {
    db.update(schema.practiceExams).set({ startedAt: Date.now() }).where(eq(schema.practiceExams.id, id)).run();
    pe.startedAt = Date.now();
  }
  return { practice: pe.status === "submitted" ? pe : { ...pe, items: pe.items.map(redactItem) } };
});
