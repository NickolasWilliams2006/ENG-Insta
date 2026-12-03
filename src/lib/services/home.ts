import "server-only";
import { and, eq, gt, inArray, lte, notInArray, count, desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { User } from "@/lib/db/schema";
import { userCourseIds, upcomingExams } from "@/lib/recommender";
import { dayKey, levelFromXp } from "@/lib/gamification/xp";
import { effectiveStreak } from "./gamify";

export function userCourses(userId: string) {
  const ids = userCourseIds(userId);
  return ids.length ? db.select().from(schema.courses).where(inArray(schema.courses.id, ids)).all() : [];
}

export function dueCount(userId: string, now = Date.now()) {
  return (
    db
      .select({ n: count() })
      .from(schema.srsCards)
      .where(and(eq(schema.srsCards.userId, userId), lte(schema.srsCards.due, now), gt(schema.srsCards.reps, 0)))
      .get()?.n ?? 0
  );
}

/** Data for the home page chrome: stories (exams, due reviews), goal ring, suggestions. */
export function getHomeData(user: User, tzOffset = 0, now = Date.now()) {
  const courses = userCourses(user.id);
  const exams = upcomingExams(user.id, now)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .map((e) => ({ ...e, course: courses.find((c) => c.id === e.courseId) }));
  const today = dayKey(now, tzOffset);
  const daily = db
    .select()
    .from(schema.dailyActivity)
    .where(and(eq(schema.dailyActivity.userId, user.id), eq(schema.dailyActivity.day, today)))
    .get();
  const following = db.select({ id: schema.follows.followingId }).from(schema.follows).where(eq(schema.follows.followerId, user.id)).all().map((r) => r.id);
  const courseIds = courses.map((c) => c.id);
  const classmateIds = courseIds.length
    ? db.select({ id: schema.enrollments.userId }).from(schema.enrollments).where(inArray(schema.enrollments.courseId, courseIds)).all().map((r) => r.id)
    : [];
  const exclude = [user.id, ...following];
  const suggestions = db
    .select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, avatarHue: schema.users.avatarHue, isOfficial: schema.users.isOfficial, school: schema.users.school })
    .from(schema.users)
    .where(and(notInArray(schema.users.id, exclude), classmateIds.length ? inArray(schema.users.id, classmateIds) : undefined))
    .orderBy(desc(schema.users.xpTotal))
    .limit(5)
    .all();
  return {
    courses,
    exams,
    due: dueCount(user.id, now),
    today: { answered: daily?.answered ?? 0, correct: daily?.correct ?? 0, goal: user.settings.dailyGoal },
    streak: effectiveStreak(user.streakCurrent, user.lastActiveDay, today),
    level: levelFromXp(user.xpTotal),
    suggestions,
  };
}
