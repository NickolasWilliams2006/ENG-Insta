import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { User } from "@/lib/db/schema";
import { aiAvailable } from "@/lib/ai/client";
import { userCourses, dueCount } from "./home";
import { examReadiness } from "./progress";

/** Practice exams for a user (newest first), without item payloads. */
export function listPractice(userId: string, examId?: string, limit = 12) {
  const where = [eq(schema.practiceExams.userId, userId)];
  if (examId) where.push(eq(schema.practiceExams.examId, examId));
  return db
    .select({
      id: schema.practiceExams.id,
      title: schema.practiceExams.title,
      status: schema.practiceExams.status,
      engine: schema.practiceExams.engine,
      score: schema.practiceExams.score,
      createdAt: schema.practiceExams.createdAt,
      submittedAt: schema.practiceExams.submittedAt,
      examId: schema.practiceExams.examId,
      courseId: schema.practiceExams.courseId,
      timeLimitMin: schema.practiceExams.timeLimitMin,
    })
    .from(schema.practiceExams)
    .where(and(...where))
    .orderBy(desc(schema.practiceExams.createdAt))
    .limit(limit)
    .all();
}

/** Courses the user studies, each with its topics — used by exam and practice forms. */
export function coursesWithTopics(userId: string) {
  const courses = userCourses(userId);
  const topics = courses.length
    ? db
        .select({ id: schema.topics.id, name: schema.topics.name, courseId: schema.topics.courseId, createdAt: schema.topics.createdAt })
        .from(schema.topics)
        .where(inArray(schema.topics.courseId, courses.map((c) => c.id)))
        .all()
    : [];
  return courses.map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    emoji: c.emoji,
    color: c.color,
    topics: topics
      .filter((t) => t.courseId === c.id)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((t) => ({ id: t.id, name: t.name })),
  }));
}

export function getStudyHub(user: User, now = Date.now()) {
  const courses = coursesWithTopics(user.id);
  const exams = db
    .select()
    .from(schema.exams)
    .where(eq(schema.exams.userId, user.id))
    .all()
    .sort((a, b) => a.examDate - b.examDate)
    .map((e) => {
      const r = examReadiness(user.id, e.id, now);
      return {
        id: e.id,
        name: e.name,
        examDate: e.examDate,
        past: e.examDate < now - 86_400_000,
        course: courses.find((c) => c.id === e.courseId) ?? null,
        readiness: r?.readiness ?? 0,
        weakest: r?.topics.slice(0, 2).map((t) => t.name) ?? [],
        topicCount: r?.topics.length ?? 0,
      };
    });
  return { due: dueCount(user.id, now), courses, exams, practice: listPractice(user.id), ai: aiAvailable() };
}

export type StudyHub = ReturnType<typeof getStudyHub>;
export type CourseWithTopics = ReturnType<typeof coursesWithTopics>[number];
