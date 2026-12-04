import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { ArrowLeft, FileText, Play, Upload, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getCourseLibrary } from "@/lib/services/social";
import { MasteryChip } from "@/components/study/MasteryChip";
import { EnrollButton } from "@/components/explore/EnrollButton";
import { PostTile } from "@/components/explore/PostTile";
import { pct, timeAgo } from "@/lib/format";
import { coverBackground, coverForCourse } from "@/lib/media/covers";

export default async function CoursePage({ params, searchParams }: { params: Promise<{ courseId: string }>; searchParams: Promise<{ topic?: string }> }) {
  const user = await requireUser();
  const { courseId } = await params;
  const { topic } = await searchParams;
  const lib = getCourseLibrary(user.id, courseId, topic ?? null);
  if (!lib) notFound();
  const { course } = lib;
  const cover = coverForCourse(course, lib.topics.map((t) => t.name));

  return (
    <div className="mx-auto max-w-[935px] pb-16 sm:px-4 sm:pt-8">
      <div className="px-4 pt-4 sm:px-0">
        <Link href="/library" className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> Library
        </Link>
        {cover && (
          <div
            className="relative mt-3 h-32 overflow-hidden rounded-2xl sm:h-44"
            style={{ background: coverBackground(cover, course.color, "", 0.75) }}
            role="img"
            aria-label="Decorative illustration"
          >
            <span className="absolute bottom-2 right-3 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white/80">AI illustration</span>
          </div>
        )}
        <header className="mt-3 flex flex-wrap items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl" style={{ background: `color-mix(in srgb, ${course.color} 18%, transparent)` }}>
            {course.emoji}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight">{course.name}</h1>
            <p className="text-sm text-fg-muted">
              {[course.code, course.subject].filter(Boolean).join(" · ")} · <Users className="inline h-3.5 w-3.5" /> {lib.members} studying
              {lib.owner && ` · by @${lib.owner.username}`} · {course.visibility === "private" ? "Private workspace" : "Public course"}
            </p>
            {course.description && <p className="mt-2 max-w-xl text-sm">{course.description}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {!lib.isOwner && <EnrollButton courseId={course.id} enrolled={lib.enrolled} />}
              {(lib.enrolled || lib.isOwner) && (
                <>
                  <Link href={`/?course=${course.id}${topic ? `&topic=${topic}` : ""}`} className="btn btn-primary btn-sm">
                    <Play className="h-4 w-4" /> Study {lib.activeTopic ? lib.activeTopic.name : "this course"}
                  </Link>
                  <Link href={`/upload?course=${course.id}`} className="btn btn-secondary btn-sm">
                    <Upload className="h-4 w-4" /> Upload material
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
      </div>

      <section className="mt-8 px-4 sm:px-0">
        <h2 className="mb-3 font-semibold">Topics</h2>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={`/library/${course.id}`} data-active={!topic} className="chip shrink-0">
            All topics
          </Link>
          {lib.topics.map((t) => (
            <Link key={t.id} href={`/library/${course.id}?topic=${t.id}`} data-active={topic === t.id} className="chip shrink-0">
              {t.name} <span className="text-fg-subtle">{t.posts}</span>
            </Link>
          ))}
        </div>
        {(lib.enrolled || lib.isOwner) && lib.topics.length > 0 && (
          <div className="card mt-4 divide-y divide-line-soft">
            {(lib.activeTopic ? lib.topics.filter((t) => t.id === lib.activeTopic!.id) : lib.topics).map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link href={`/library/${course.id}?topic=${t.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                  {t.name}
                </Link>
                <span className="hidden text-xs text-fg-muted sm:inline">{t.attempts ? `${pct(t.accuracy)} accuracy · ${t.attempts} answers` : "not practiced"}</span>
                <MasteryChip level={t.level} />
                <Link href={`/?course=${course.id}&topic=${t.id}&mode=questions`} className="text-xs font-semibold text-link">
                  Quiz
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {lib.documents.length > 0 && (
        <section className="mt-8 px-4 sm:px-0">
          <h2 className="mb-1 font-semibold">Your documents</h2>
          <p className="mb-3 text-xs text-fg-muted">Private to you. Every generated post links back to the exact slide or page it came from.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {lib.documents.map((d) => (
              <Link key={d.id} href={`/documents/${d.id}`} className="card flex items-center gap-3 p-3 text-sm transition hover:bg-soft">
                <FileText className="h-5 w-5 shrink-0 text-fg-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{d.title}</span>
                  <span className="text-xs text-fg-muted">
                    {d.kind.replace(/_/g, " ")} · {timeAgo(d.createdAt)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 px-4 font-semibold sm:px-0">{lib.activeTopic ? `Posts on ${lib.activeTopic.name}` : "Posts"}</h2>
        {lib.posts.length ? (
          <div className="grid grid-cols-3 gap-[3px]">
            {lib.posts.map((p) => (
              <PostTile key={p.id} post={p} />
            ))}
          </div>
        ) : (
          <p className={clsx("px-4 text-sm text-fg-muted sm:px-0")}>No posts here yet.</p>
        )}
      </section>
    </div>
  );
}
