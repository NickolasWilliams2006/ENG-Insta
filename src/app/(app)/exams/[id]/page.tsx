import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Dumbbell, FileQuestion, Layers, Moon, RotateCcw } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { buildStudyPlan, type PlanDay } from "@/lib/services/progress";
import { coursesWithTopics, listPractice } from "@/lib/services/study";
import { aiAvailable } from "@/lib/ai/client";
import { getTzOffset } from "@/lib/tz";
import { countdown, pct, timeAgo } from "@/lib/format";
import { Ring } from "@/components/ui/Ring";
import { MasteryChip } from "@/components/study/MasteryChip";
import { EditExamButtons, StartPracticeButton } from "@/components/study/StudyActions";

const TASK_ICON = { review: Layers, learn: BookOpen, practice: Dumbbell, exam: FileQuestion, rest: Moon };

function PlanDayCard({ d, today }: { d: PlanDay; today?: boolean }) {
  return (
    <li className={`card p-4 ${today ? "ring-2 ring-brand" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{d.label}</span>
        <span className="text-xs text-fg-muted">
          {d.phase === "exam" ? "Exam day" : d.phase === "review" ? "Final review" : d.phase === "practice" ? "Practice" : "Learn"} · ~{d.minutes} min
        </span>
      </div>
      <ul className="mt-2 space-y-1.5">
        {d.tasks.map((t, j) => {
          const Icon = TASK_ICON[t.kind];
          return (
            <li key={j} className="flex gap-2 text-sm">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" />
              <span>{t.text}</span>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const plan = buildStudyPlan(user.id, id, await getTzOffset());
  if (!plan) notFound();
  const { readiness: r } = plan;
  const exam = r.exam;
  const courses = coursesWithTopics(user.id);
  const course = courses.find((c) => c.id === exam.courseId);
  const practice = listPractice(user.id, exam.id);
  const cd = countdown(exam.examDate);
  const past = exam.examDate < Date.now();
  const due = r.topics.reduce((a, t) => a + t.due, 0);

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-16 pt-4 sm:pt-8">
      <Link href="/study" className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> Study
      </Link>

      <header className="mt-3 flex flex-wrap items-start gap-5">
        <Ring value={r.readiness} size={96} stroke={8} tone="auto" label={pct(r.readiness)} sub="predicted" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight">{exam.name}</h1>
          <p className="text-sm text-fg-muted">
            {course?.emoji} {course?.name} · {new Date(exam.examDate).toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
          </p>
          <p className="mt-1 text-sm font-bold text-brand">{past ? "This exam has passed" : cd.label}</p>
          {exam.goals && <p className="mt-2 text-sm">🎯 {exam.goals}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {!past && <StartPracticeButton courseId={exam.courseId} examId={exam.id} ai={aiAvailable()} />}
            {due > 0 && (
              <Link href={`/study/review?course=${exam.courseId}`} className="btn btn-secondary btn-sm">
                <RotateCcw className="h-4 w-4" /> Review {due} due
              </Link>
            )}
            <EditExamButtons courses={courses} exam={{ ...exam }} />
          </div>
        </div>
      </header>

      <p className="mt-4 rounded-xl bg-soft px-4 py-3 text-xs text-fg-muted">
        Readiness is a prediction from your own data: 50% mastery level, 30% predicted recall on exam day (from spaced-repetition memory models), 20% recent accuracy. It
        isn&apos;t a grade — it tells you where to spend time.
      </p>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Topics, weakest first</h2>
        {r.topics.length === 0 ? (
          <p className="text-sm text-fg-muted">This course has no topics yet.</p>
        ) : (
          <div className="card divide-y divide-line-soft">
            {r.topics.map((t) => (
              <Link key={t.topicId} href={`/library/${exam.courseId}?topic=${t.topicId}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-soft">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{t.name}</span>
                    <MasteryChip level={t.level} />
                  </div>
                  <div className="mt-0.5 text-xs text-fg-muted">
                    {t.attempts ? `${pct(t.accuracy)} recent accuracy · ${t.attempts} answers` : "Not practiced yet"}
                    {t.recallOnExamDay !== null && ` · ${pct(t.recallOnExamDay)} predicted recall on exam day`}
                    {t.due > 0 && ` · ${t.due} due`}
                  </div>
                </div>
                <div className="w-24 shrink-0">
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.round(t.readiness * 100)}%`, background: t.readiness >= 0.75 ? "var(--success)" : t.readiness >= 0.45 ? "var(--warning)" : "var(--danger)" }}
                    />
                  </div>
                  <div className="mt-1 text-right text-[11px] tabular-nums text-fg-muted">{pct(t.readiness)}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {!past && (
        <section className="mt-8">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
            <CalendarDays className="h-5 w-5" /> Study plan
          </h2>
          <p className="mb-3 text-sm text-fg-muted">Built from your due-card forecast and weakest topics. Weak topics come back every couple of days instead of being crammed once.</p>
          <ol className="space-y-2">
            {plan.plan.slice(0, 7).map((d, i) => (
              <PlanDayCard key={d.date} d={d} today={i === 0} />
            ))}
          </ol>
          {plan.plan.length > 7 && (
            <details className="mt-2">
              <summary className="cursor-pointer py-2 text-sm font-semibold text-link">Show the rest of the plan ({plan.plan.length - 7} more days)</summary>
              <ol className="space-y-2">
                {plan.plan.slice(7).map((d) => (
                  <PlanDayCard key={d.date} d={d} />
                ))}
              </ol>
            </details>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Practice exams for this exam</h2>
        {practice.length === 0 ? (
          <p className="text-sm text-fg-muted">None yet. Take one about a week out, and another three days before.</p>
        ) : (
          <div className="card divide-y divide-line-soft">
            {practice.map((p) => (
              <Link key={p.id} href={`/practice/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-soft">
                <span className="truncate">{p.title}</span>
                <span className="shrink-0 text-fg-muted">
                  {p.status === "submitted" ? <b className="text-fg">{pct(p.score)}</b> : p.status} · {timeAgo(p.createdAt)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
