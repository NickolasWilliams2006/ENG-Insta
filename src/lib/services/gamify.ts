import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { BADGE_MAP } from "@/lib/gamification/badges";
import { DAILY_GOAL_BONUS, dayKey, previousDay } from "@/lib/gamification/xp";
import { newId } from "@/lib/api";

export function notify(
  userId: string,
  kind: string,
  opts: { actorId?: string | null; postId?: string | null; data?: Record<string, unknown>; now?: number } = {},
) {
  if (opts.actorId && opts.actorId === userId) return; // don't notify yourself
  db.insert(schema.notifications)
    .values({
      id: newId(),
      userId,
      kind,
      actorId: opts.actorId ?? null,
      postId: opts.postId ?? null,
      data: opts.data ?? null,
      createdAt: opts.now ?? Date.now(),
    })
    .run();
}

export function awardXp(
  userId: string,
  amount: number,
  reason: string,
  opts: { courseId?: string | null; postId?: string | null; now?: number; tzOffset?: number } = {},
) {
  if (amount <= 0) return;
  const now = opts.now ?? Date.now();
  db.insert(schema.xpEvents)
    .values({ userId, amount, reason, courseId: opts.courseId ?? null, postId: opts.postId ?? null, createdAt: now })
    .run();
  db.update(schema.users).set({ xpTotal: sql`${schema.users.xpTotal} + ${amount}` }).where(eq(schema.users.id, userId)).run();
  bumpDaily(userId, { xp: amount }, now, opts.tzOffset);
}

export function awardBadge(userId: string, badge: string, now = Date.now()): boolean {
  if (!BADGE_MAP.has(badge)) return false;
  const res = db
    .insert(schema.userBadges)
    .values({ userId, badge, earnedAt: now })
    .onConflictDoNothing()
    .run();
  if (res.changes > 0) {
    notify(userId, "badge", { data: { badge }, now });
    return true;
  }
  return false;
}

export function bumpDaily(
  userId: string,
  delta: Partial<{ answered: number; correct: number; reviewed: number; xp: number; activeMs: number }>,
  now = Date.now(),
  tzOffset = 0,
) {
  const day = dayKey(now, tzOffset);
  const d = schema.dailyActivity;
  db.insert(d)
    .values({ userId, day, answered: delta.answered ?? 0, correct: delta.correct ?? 0, reviewed: delta.reviewed ?? 0, xp: delta.xp ?? 0, activeMs: delta.activeMs ?? 0 })
    .onConflictDoUpdate({
      target: [d.userId, d.day],
      set: {
        answered: sql`${d.answered} + ${delta.answered ?? 0}`,
        correct: sql`${d.correct} + ${delta.correct ?? 0}`,
        reviewed: sql`${d.reviewed} + ${delta.reviewed ?? 0}`,
        xp: sql`${d.xp} + ${delta.xp ?? 0}`,
        activeMs: sql`${d.activeMs} + ${delta.activeMs ?? 0}`,
      },
    })
    .run();
}

/**
 * Checks whether today's goal was just met; if so marks it, extends the streak,
 * and awards the goal bonus + streak badges. Returns the streak status.
 */
export function checkDailyGoal(userId: string, now = Date.now(), tzOffset = 0) {
  const user = db.select().from(schema.users).where(eq(schema.users.id, userId)).get();
  if (!user) return null;
  const day = dayKey(now, tzOffset);
  const row = db
    .select()
    .from(schema.dailyActivity)
    .where(and(eq(schema.dailyActivity.userId, userId), eq(schema.dailyActivity.day, day)))
    .get();
  const goal = user.settings.dailyGoal;
  const answered = row?.answered ?? 0;
  let justMet = false;
  let streak = effectiveStreak(user.streakCurrent, user.lastActiveDay, day);
  if (row && !row.goalMet && answered >= goal) {
    justMet = true;
    db.update(schema.dailyActivity)
      .set({ goalMet: true })
      .where(and(eq(schema.dailyActivity.userId, userId), eq(schema.dailyActivity.day, day)))
      .run();
    streak = user.lastActiveDay === previousDay(day) ? user.streakCurrent + 1 : user.lastActiveDay === day ? user.streakCurrent : 1;
    db.update(schema.users)
      .set({ streakCurrent: streak, streakBest: Math.max(user.streakBest, streak), lastActiveDay: day })
      .where(eq(schema.users.id, userId))
      .run();
    awardXp(userId, DAILY_GOAL_BONUS, "daily goal", { now, tzOffset });
    if (streak >= 3) awardBadge(userId, "streak_3", now);
    if (streak >= 7) awardBadge(userId, "streak_7", now);
    if (streak >= 30) awardBadge(userId, "streak_30", now);
  }
  return { justMet, streak, answered, goal };
}

/** Streak shown to the user: broken if the last goal day is before yesterday. */
export function effectiveStreak(streak: number, lastDay: string | null, today: string): number {
  if (!lastDay) return 0;
  if (lastDay === today || lastDay === previousDay(today)) return streak;
  return 0;
}
