import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { Onboarding } from "@/components/auth/Onboarding";
import { ToastProvider } from "@/components/ui/Toast";
import { userCourseIds } from "@/lib/recommender";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const courses = db.select().from(schema.courses).where(eq(schema.courses.visibility, "public")).all();
  const counts = new Map<string, number>();
  for (const c of courses) {
    counts.set(c.id, db.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.courseId, c.id)).all().length);
  }
  return (
    <ToastProvider>
      <Onboarding
        name={user.displayName.split(" ")[0]}
        enrolled={userCourseIds(user.id)}
        courses={courses.map((c) => ({ id: c.id, name: c.name, code: c.code, emoji: c.emoji, color: c.color, description: c.description, posts: counts.get(c.id) ?? 0 }))}
      />
    </ToastProvider>
  );
}
