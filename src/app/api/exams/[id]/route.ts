import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { examBody, checkTopics } from "@/lib/services/exams";

type Ctx = { params: Promise<{ id: string }> };

function own(id: string, userId: string) {
  const exam = db.select().from(schema.exams).where(and(eq(schema.exams.id, id), eq(schema.exams.userId, userId))).get();
  if (!exam) throw new ApiError(404, "Exam not found");
  return exam;
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const exam = own(id, user.id);
  const input = await parseBody(req, examBody.partial().omit({ courseId: true }));
  if (input.topicIds) checkTopics(exam.courseId, input.topicIds);
  db.update(schema.exams).set(input).where(eq(schema.exams.id, id)).run();
  return { exam: own(id, user.id) };
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  own(id, user.id);
  db.delete(schema.exams).where(eq(schema.exams.id, id)).run();
  return { ok: true };
});
