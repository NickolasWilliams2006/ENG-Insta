import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, newId, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadAccessibleCourse } from "@/lib/services/access";
import { examBody, checkTopics } from "@/lib/services/exams";

/** Creates an exam; the feed starts prioritizing its topics as the date approaches. */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, examBody);
  loadAccessibleCourse(input.courseId, user.id);
  checkTopics(input.courseId, input.topicIds);
  if (input.examDate < Date.now() - 86_400_000) throw new ApiError(400, "Exam date is in the past");
  const id = newId();
  db.insert(schema.exams).values({ id, userId: user.id, ...input }).run();
  return { exam: db.select().from(schema.exams).where(eq(schema.exams.id, id)).get() };
});
