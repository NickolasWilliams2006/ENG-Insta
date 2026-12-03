import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { userCourses } from "@/lib/services/home";
import { Assistant } from "@/components/assistant/Assistant";

export const metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const user = await requireUser();
  const courses = userCourses(user.id).map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }));
  return (
    <Suspense>
      <Assistant courses={courses} />
    </Suspense>
  );
}
