import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireApiUser } from "@/lib/auth/session";

/** Downloads everything stored about the user as JSON (data portability). */
export async function GET() {
  let user;
  try {
    user = await requireApiUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const data = {
    exportedAt: new Date().toISOString(),
    profile: { ...user, passwordHash: undefined },
    courses: db.select().from(schema.courses).where(eq(schema.courses.ownerId, user.id)).all(),
    enrollments: db.select().from(schema.enrollments).where(eq(schema.enrollments.userId, user.id)).all(),
    documents: db.select().from(schema.documents).where(eq(schema.documents.ownerId, user.id)).all(),
    posts: db.select().from(schema.posts).where(eq(schema.posts.authorId, user.id)).all(),
    attempts: db.select().from(schema.attempts).where(eq(schema.attempts.userId, user.id)).all(),
    srsCards: db.select().from(schema.srsCards).where(eq(schema.srsCards.userId, user.id)).all(),
    topicMastery: db.select().from(schema.topicMastery).where(eq(schema.topicMastery.userId, user.id)).all(),
    exams: db.select().from(schema.exams).where(eq(schema.exams.userId, user.id)).all(),
    practiceExams: db.select().from(schema.practiceExams).where(eq(schema.practiceExams.userId, user.id)).all(),
    comments: db.select().from(schema.comments).where(eq(schema.comments.userId, user.id)).all(),
    xpEvents: db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id)).all(),
    badges: db.select().from(schema.userBadges).where(eq(schema.userBadges.userId, user.id)).all(),
    dailyActivity: db.select().from(schema.dailyActivity).where(eq(schema.dailyActivity.userId, user.id)).all(),
    assistantThreads: db.select().from(schema.assistantThreads).where(eq(schema.assistantThreads.userId, user.id)).all(),
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="synapse-export-${user.username}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
