import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadAccessibleCourse } from "@/lib/services/access";

const body = z.object({ on: z.boolean() });
type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  loadAccessibleCourse(id, user.id);
  const { on } = await parseBody(req, body);
  if (on) {
    db.insert(schema.enrollments)
      .values({ userId: user.id, courseId: id, active: true })
      .onConflictDoUpdate({ target: [schema.enrollments.userId, schema.enrollments.courseId], set: { active: true } })
      .run();
  } else {
    db.update(schema.enrollments)
      .set({ active: false })
      .where(and(eq(schema.enrollments.userId, user.id), eq(schema.enrollments.courseId, id)))
      .run();
  }
  return { enrolled: on };
});
