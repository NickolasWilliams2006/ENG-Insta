import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProgress } from "@/lib/services/progress";
import { userCourses } from "@/lib/services/home";
import { getTzOffset } from "@/lib/tz";
import { Ring } from "@/components/ui/Ring";
import { NewCourseButton } from "@/components/study/NewCourseButton";
import { LEVEL_SCORE } from "@/lib/learning/mastery";

export const metadata = { title: "Library" };

/** Your course workspaces: progress per course and a way to start a private one. */
export default async function LibraryPage() {
  const user = await requireUser();
  const courses = userCourses(user.id);
  const progress = getProgress(user, await getTzOffset());
  return (
    <div className="mx-auto max-w-[760px] px-4 pb-16 pt-4 sm:pt-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Library</h1>
          <p className="mt-1 text-sm text-fg-muted">Your courses, their topics, and the documents you&apos;ve uploaded.</p>
        </div>
        <NewCourseButton />
      </div>
      <div className="mt-6 space-y-3">
        {courses.map((c) => {
          const topics = progress.topics.filter((t) => t.courseId === c.id);
          const mastery = topics.length ? topics.reduce((a, t) => a + LEVEL_SCORE[t.level], 0) / topics.length : 0;
          const due = topics.reduce((a, t) => a + t.due, 0);
          return (
            <Link key={c.id} href={`/library/${c.id}`} className="card flex items-center gap-4 p-4 transition hover:bg-soft">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: `color-mix(in srgb, ${c.color} 18%, transparent)` }}>
                {c.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{c.name}</div>
                <div className="text-sm text-fg-muted">
                  {topics.length} topic{topics.length === 1 ? "" : "s"}
                  {due ? ` · ${due} due` : ""} · {c.visibility === "private" ? "private" : "public"}
                </div>
              </div>
              <Ring value={mastery} size={46} stroke={5} label={`${Math.round(mastery * 100)}`} sub="mastery" />
              <ChevronRight className="h-4 w-4 text-fg-subtle" />
            </Link>
          );
        })}
        {courses.length === 0 && <p className="text-sm text-fg-muted">You&apos;re not in any courses yet.</p>}
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/explore" className="text-link">
          Browse public courses →
        </Link>
      </p>
    </div>
  );
}
