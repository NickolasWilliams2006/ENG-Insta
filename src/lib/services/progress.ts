import "server-only";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { MasteryLevel, User } from "@/lib/db/schema";
import { retrievability, retrievabilityIn } from "@/lib/learning/srs";
import { LEVEL_ORDER, LEVEL_SCORE } from "@/lib/learning/mastery";
import { dayKey, levelFromXp } from "@/lib/gamification/xp";
import { effectiveStreak } from "./gamify";
import { userCourseIds, upcomingExams } from "@/lib/recommender";

const DAY = 86_400_000;

export interface TopicProgress {
  topicId: string;
  name: string;
  courseId: string;
  courseName: string;
  courseEmoji: string;
  courseColor: string;
  level: MasteryLevel;
  retention: number | null; // mean predicted recall now
  accuracy: number; // recent EW accuracy
  attempts: number;
  seen: number;
  overconfident: number;
  cards: number;
  due: number;
}

/** Everything the retention dashboard needs, computed from attempts, FSRS cards and mastery rows. */
export function getProgress(user: User, tzOffset = 0, now = Date.now()) {
  const userId = user.id;
  const courseIds = userCourseIds(userId);
  const today = dayKey(now, tzOffset);
  const lvl = levelFromXp(user.xpTotal);

  const cards = db.select().from(schema.srsCards).where(eq(schema.srsCards.userId, userId)).all();
  const reviewed = cards.filter((c) => c.reps > 0);
  const rNow = reviewed.map((c) => retrievability(c, now));
  const meanRetention = rNow.length ? rNow.reduce((a, b) => a + b, 0) / rNow.length : null;
  const endOfToday = now + DAY - ((now - tzOffset * 60_000) % DAY);
  const dueNow = reviewed.filter((c) => c.due <= now).length;
  const dueToday = reviewed.filter((c) => c.due <= endOfToday).length;

  // Forecast: reviews due per day for the next 14 days, and predicted average recall if you stop studying.
  const forecast = Array.from({ length: 14 }, (_, i) => {
    const start = i === 0 ? 0 : endOfToday + (i - 1) * DAY;
    const end = endOfToday + i * DAY;
    const due = reviewed.filter((c) => c.due > start && c.due <= end).length;
    const recall = reviewed.length ? reviewed.reduce((a, c) => a + retrievabilityIn(c, i, now), 0) / reviewed.length : null;
    return { day: dayKey(now + i * DAY, tzOffset), due, recall };
  });

  // Memory strength distribution (FSRS stability, days).
  const stabilityBuckets = [
    { label: "< 1 day", max: 1 },
    { label: "1–7 days", max: 7 },
    { label: "1–4 weeks", max: 28 },
    { label: "1–3 months", max: 90 },
    { label: "3+ months", max: Infinity },
  ].map((b, i, arr) => ({
    label: b.label,
    count: reviewed.filter((c) => c.stability < b.max && (i === 0 || c.stability >= arr[i - 1].max)).length,
  }));

  // Daily activity for the last 30 days.
  const since = dayKey(now - 29 * DAY, tzOffset);
  const activityRows = db
    .select()
    .from(schema.dailyActivity)
    .where(and(eq(schema.dailyActivity.userId, userId), gte(schema.dailyActivity.day, since)))
    .all();
  const activity = Array.from({ length: 30 }, (_, i) => {
    const day = dayKey(now - (29 - i) * DAY, tzOffset);
    const r = activityRows.find((a) => a.day === day);
    return { day, answered: r?.answered ?? 0, correct: r?.correct ?? 0, reviewed: r?.reviewed ?? 0, xp: r?.xp ?? 0, goalMet: r?.goalMet ?? false, activeMin: Math.round((r?.activeMs ?? 0) / 60000) };
  });

  // Calibration: how accurate each confidence level actually was.
  const calib = db
    .select({ confidence: schema.attempts.confidence, n: sql<number>`count(*)`, correct: sql<number>`sum(${schema.attempts.correct})` })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, userId), sql`${schema.attempts.confidence} IS NOT NULL`))
    .groupBy(schema.attempts.confidence)
    .all();
  const calibration = (["knew", "somewhat", "guessed", "unknown"] as const).map((c) => {
    const r = calib.find((x) => x.confidence === c);
    return { confidence: c, n: r?.n ?? 0, accuracy: r && r.n ? r.correct / r.n : null };
  });

  // Seeing → answering → understanding → remembering funnel (distinct posts).
  const seenPosts = db
    .select({ n: sql<number>`count(distinct ${schema.interactions.postId})` })
    .from(schema.interactions)
    .where(and(eq(schema.interactions.userId, userId), inArray(schema.interactions.kind, ["dwell", "impression"])))
    .get()?.n ?? 0;
  const answeredPosts = cards.length;
  const correctPosts = cards.filter((c) => c.correctCount > 0).length;
  const rememberedPosts = reviewed.filter((c) => c.reviewDays >= 2 && retrievability(c, now) >= 0.85).length;
  const funnel = [
    { key: "seen", label: "Seen", n: Math.max(seenPosts, answeredPosts), hint: "Posts you spent time on" },
    { key: "answered", label: "Answered", n: answeredPosts, hint: "Questions you attempted at least once" },
    { key: "understood", label: "Answered correctly", n: correctPosts, hint: "At least one correct answer" },
    { key: "remembered", label: "Remembered", n: rememberedPosts, hint: "Recalled on 2+ separate days and still ≥85% likely to recall now" },
  ];

  // Per-topic mastery.
  const topicRows = courseIds.length
    ? db
        .select({
          topicId: schema.topics.id,
          name: schema.topics.name,
          courseId: schema.courses.id,
          courseName: schema.courses.name,
          courseEmoji: schema.courses.emoji,
          courseColor: schema.courses.color,
        })
        .from(schema.topics)
        .innerJoin(schema.courses, eq(schema.courses.id, schema.topics.courseId))
        .where(inArray(schema.topics.courseId, courseIds))
        .all()
    : [];
  const mastery = new Map(db.select().from(schema.topicMastery).where(eq(schema.topicMastery.userId, userId)).all().map((m) => [m.topicId, m]));
  const topics: TopicProgress[] = topicRows.map((t) => {
    const m = mastery.get(t.topicId);
    const tc = reviewed.filter((c) => c.topicId === t.topicId);
    return {
      ...t,
      level: (m?.level as MasteryLevel) ?? "new",
      retention: tc.length ? tc.reduce((a, c) => a + retrievability(c, now), 0) / tc.length : null,
      accuracy: m?.recentAccuracy ?? 0,
      attempts: m?.attemptCount ?? 0,
      seen: m?.seenCount ?? 0,
      overconfident: m?.overconfidentErrors ?? 0,
      cards: tc.length,
      due: tc.filter((c) => c.due <= now).length,
    };
  });
  const levelCounts = LEVEL_ORDER.map((l) => ({ level: l, n: topics.filter((t) => t.level === l).length }));
  const weakTopics = topics
    .filter((t) => t.attempts >= 2)
    .sort((a, b) => a.accuracy + (a.retention ?? 0.5) - (b.accuracy + (b.retention ?? 0.5)))
    .slice(0, 5);
  const misconceptions = topics.filter((t) => t.overconfident > 0).sort((a, b) => b.overconfident - a.overconfident).slice(0, 5);

  const totals = db
    .select({ n: sql<number>`count(*)`, correct: sql<number>`coalesce(sum(${schema.attempts.correct}),0)` })
    .from(schema.attempts)
    .where(eq(schema.attempts.userId, userId))
    .get() ?? { n: 0, correct: 0 };

  // Retention verification: predicted vs actual recall on reviews (is the model calibrated?).
  const logs = db
    .select({ r: schema.reviewLogs.retrievability, correct: schema.reviewLogs.correct })
    .from(schema.reviewLogs)
    .where(and(eq(schema.reviewLogs.userId, userId), sql`${schema.reviewLogs.retrievability} IS NOT NULL`, sql`${schema.reviewLogs.elapsedDays} >= 1`))
    .all();
  const memoryCheck = logs.length
    ? { reviews: logs.length, predicted: logs.reduce((a, l) => a + (l.r ?? 0), 0) / logs.length, actual: logs.filter((l) => l.correct).length / logs.length }
    : null;

  const badges = db.select().from(schema.userBadges).where(eq(schema.userBadges.userId, userId)).orderBy(desc(schema.userBadges.earnedAt)).all();

  return {
    xp: user.xpTotal,
    level: lvl,
    streak: effectiveStreak(user.streakCurrent, user.lastActiveDay, today),
    bestStreak: user.streakBest,
    dailyGoal: user.settings.dailyGoal,
    today: activity[activity.length - 1],
    answered: totals.n,
    accuracy: totals.n ? totals.correct / totals.n : null,
    meanRetention,
    cardsTracked: reviewed.length,
    dueNow,
    dueToday,
    forecast,
    stabilityBuckets,
    activity,
    calibration,
    funnel,
    topics,
    levelCounts,
    weakTopics,
    misconceptions,
    memoryCheck,
    badges,
    exams: upcomingExams(userId, now),
  };
}

export type Progress = ReturnType<typeof getProgress>;

/** Predicted exam readiness: mastery level + predicted recall on exam day, per exam topic. */
export function examReadiness(userId: string, examId: string, now = Date.now()) {
  const exam = db.select().from(schema.exams).where(and(eq(schema.exams.id, examId), eq(schema.exams.userId, userId))).get();
  if (!exam) return null;
  const topicList = exam.topicIds.length
    ? db.select().from(schema.topics).where(inArray(schema.topics.id, exam.topicIds)).all()
    : db.select().from(schema.topics).where(eq(schema.topics.courseId, exam.courseId)).all();
  const mastery = new Map(db.select().from(schema.topicMastery).where(eq(schema.topicMastery.userId, userId)).all().map((m) => [m.topicId, m]));
  const cards = db.select().from(schema.srsCards).where(and(eq(schema.srsCards.userId, userId), eq(schema.srsCards.courseId, exam.courseId))).all();
  const daysUntil = Math.max(0, (exam.examDate - now) / DAY);
  const topics = topicList.map((t) => {
    const m = mastery.get(t.id);
    const tc = cards.filter((c) => c.topicId === t.id && c.reps > 0);
    const recallOnExamDay = tc.length ? tc.reduce((a, c) => a + retrievabilityIn(c, daysUntil, now), 0) / tc.length : null;
    const level = (m?.level as MasteryLevel) ?? "new";
    const readiness = 0.5 * LEVEL_SCORE[level] + 0.3 * (recallOnExamDay ?? 0) + 0.2 * (m?.recentAccuracy ?? 0);
    return {
      topicId: t.id,
      name: t.name,
      level,
      accuracy: m?.recentAccuracy ?? 0,
      attempts: m?.attemptCount ?? 0,
      recallOnExamDay,
      due: tc.filter((c) => c.due <= now).length,
      readiness,
    };
  });
  const readiness = topics.length ? topics.reduce((a, t) => a + t.readiness, 0) / topics.length : 0;
  return { exam, daysUntil, topics: topics.sort((a, b) => a.readiness - b.readiness), readiness };
}

export interface PlanDay {
  date: string;
  label: string;
  phase: "learn" | "practice" | "review" | "exam";
  focus: string[];
  tasks: { kind: "review" | "learn" | "practice" | "exam" | "rest"; text: string }[];
  minutes: number;
}

/**
 * Builds a day-by-day plan from real data: due-card forecast, weakest exam topics,
 * and the exam date. Weak topics recur with spacing (interleaved, not blocked).
 */
export function buildStudyPlan(userId: string, examId: string, tzOffset = 0, now = Date.now()) {
  const r = examReadiness(userId, examId, now);
  if (!r) return null;
  const user = db.select().from(schema.users).where(eq(schema.users.id, userId)).get()!;
  const goal = user.settings.dailyGoal;
  const days = Math.min(21, Math.ceil(r.daysUntil));
  const cards = db
    .select()
    .from(schema.srsCards)
    .where(and(eq(schema.srsCards.userId, userId), eq(schema.srsCards.courseId, r.exam.courseId)))
    .all()
    .filter((c) => c.reps > 0);
  const queue = [...r.topics]; // weakest first
  const lastFocus = new Map<string, number>();
  const plan: PlanDay[] = [];
  for (let i = 0; i <= days; i++) {
    const date = dayKey(now + i * DAY, tzOffset);
    const left = r.daysUntil - i;
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(now + i * DAY).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    if (left < 1 && i === days) {
      plan.push({ date, label, phase: "exam", focus: [], tasks: [{ kind: "exam", text: `${r.exam.name} — light warm-up only: 10 easy recall cards, then stop.` }], minutes: 10 });
      break;
    }
    const due = cards.filter((c) => c.due > now + (i - 1) * DAY && c.due <= now + i * DAY).length + (i === 0 ? cards.filter((c) => c.due <= now).length : 0);
    const phase: PlanDay["phase"] = left <= 3 ? "review" : left <= 14 ? "practice" : "learn";
    // Pick 2 focus topics: weakest that weren't focused in the last 2 days.
    const focus = queue
      .filter((t) => i - (lastFocus.get(t.topicId) ?? -99) >= 2)
      .slice(0, phase === "review" ? 3 : 2);
    focus.forEach((t) => lastFocus.set(t.topicId, i));
    const tasks: PlanDay["tasks"] = [];
    if (due) tasks.push({ kind: "review", text: `Review ${due} due card${due === 1 ? "" : "s"} first (spaced repetition).` });
    for (const t of focus) {
      if (t.level === "new" || t.level === "seen") tasks.push({ kind: "learn", text: `Learn ${t.name}: read the concept posts, then answer 5 questions.` });
      else if (t.level === "learning") tasks.push({ kind: "practice", text: `Strengthen ${t.name}: ${Math.round(t.accuracy * 100)}% recent accuracy — do 8 mixed questions with confidence ratings.` });
      else tasks.push({ kind: "practice", text: `Keep ${t.name} fresh: 4 harder questions.` });
    }
    if (phase !== "learn" && (Math.round(left) === 7 || Math.round(left) === 3 || (days < 7 && i === Math.floor(days / 2)))) {
      tasks.push({ kind: "exam", text: "Take a timed practice exam, then review every miss." });
    }
    if (!tasks.length) tasks.push({ kind: "rest", text: "Light day — a 10-minute mixed feed session keeps things fresh." });
    const minutes = Math.min(90, Math.round(due * 0.6 + focus.length * 12 + (tasks.some((t) => t.kind === "exam") ? 30 : 0)) || 10);
    plan.push({ date, label, phase, focus: focus.map((t) => t.name), tasks, minutes });
  }
  return { readiness: r, plan, dailyGoal: goal };
}

export function planToMarkdown(p: NonNullable<ReturnType<typeof buildStudyPlan>>): string {
  const lines = [
    `**${p.readiness.exam.name}** in ${Math.ceil(p.readiness.daysUntil)} day(s) · predicted readiness ${Math.round(p.readiness.readiness * 100)}%`,
    "",
    `Weakest topics: ${p.readiness.topics.slice(0, 3).map((t) => `${t.name} (${t.level})`).join(", ") || "none yet"}.`,
    "",
  ];
  for (const d of p.plan.slice(0, 10)) {
    lines.push(`**${d.label}** · ~${d.minutes} min`);
    for (const t of d.tasks) lines.push(`- ${t.text}`);
    lines.push("");
  }
  return lines.join("\n");
}
