"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, FileQuestion, Loader2, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { Sheet } from "@/components/ui/Sheet";
import type { CourseWithTopics } from "@/lib/services/study";
import { ExamForm } from "./ExamForm";

export function NewExamButton({ courses, className }: { courses: CourseWithTopics[]; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={className ?? "btn btn-secondary btn-sm"}>
        <CalendarPlus className="h-4 w-4" /> Add exam
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Add an exam">
        <ExamForm courses={courses} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

export function EditExamButtons({
  courses,
  exam,
}: {
  courses: CourseWithTopics[];
  exam: { id: string; courseId: string; name: string; examDate: number; topicIds: string[]; difficulty: "easier" | "balanced" | "harder"; goals: string };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (!confirm(`Delete “${exam.name}”? Practice exams you took stay in your history.`)) return;
    setBusy(true);
    try {
      await api(`/api/exams/${exam.id}`, undefined, "DELETE");
      router.push("/study");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex gap-2">
      <button onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
        <Pencil className="h-4 w-4" /> Edit
      </button>
      <button onClick={remove} disabled={busy} className="btn btn-ghost btn-sm text-danger" aria-label="Delete exam">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Edit exam">
        <ExamForm courses={courses} initial={exam} onDone={() => setOpen(false)} />
      </Sheet>
    </div>
  );
}

/**
 * Builds a practice exam (server assembles it from labeled sources: instructor files, the question bank,
 * and — if an API key is configured — new AI-written questions grounded in the student's documents).
 */
export function StartPracticeButton({
  courses,
  courseId: fixedCourse,
  examId,
  topicIds,
  ai,
  label = "Practice exam",
  className,
}: {
  courses?: CourseWithTopics[];
  courseId?: string;
  examId?: string;
  topicIds?: string[];
  ai: boolean;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState(fixedCourse ?? courses?.[0]?.id ?? "");
  const [count, setCount] = useState(12);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [engine, setEngine] = useState<"auto" | "offline">(ai ? "auto" : "offline");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ practiceId: string }>("/api/practice", {
        examId: examId ?? null,
        courseId,
        topicIds,
        questionCount: count,
        timeLimitMin: minutes ?? undefined,
        engine,
      });
      router.push(`/practice/${r.practiceId}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className={className ?? "btn btn-primary btn-sm"}>
        <FileQuestion className="h-4 w-4" /> {label}
      </button>
      <Sheet open={open} onClose={() => !busy && setOpen(false)} title="New practice exam">
        <div className="space-y-4 p-4">
          {!fixedCourse && courses && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Course</span>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input">
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Questions</legend>
            <div className="flex gap-2">
              {[8, 12, 20, 30].map((n) => (
                <button key={n} data-active={count === n} onClick={() => setCount(n)} className="chip">
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Time limit</legend>
            <div className="flex flex-wrap gap-2">
              {[null, 15, 30, 60, 90].map((m) => (
                <button key={m ?? "auto"} data-active={minutes === m} onClick={() => setMinutes(m)} className="chip">
                  {m === null ? `Auto (~${Math.max(10, Math.round(count * 2.5))} min)` : `${m} min`}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Questions come from</legend>
            <div className="space-y-2">
              <label className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${engine === "auto" ? "border-brand" : "border-line-soft"} ${ai ? "" : "opacity-50"}`}>
                <input type="radio" disabled={!ai} checked={engine === "auto"} onChange={() => setEngine("auto")} className="mt-0.5 accent-[var(--brand)]" />
                <span>
                  <b>Mixed:</b> about half new AI-written questions grounded in your documents, half from your question bank
                  {!ai && <span className="mt-1 block text-xs text-fg-muted">Needs ANTHROPIC_API_KEY on the server.</span>}
                </span>
              </label>
              <label className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${engine === "offline" ? "border-brand" : "border-line-soft"}`}>
                <input type="radio" checked={engine === "offline"} onChange={() => setEngine("offline")} className="mt-0.5 accent-[var(--brand)]" />
                <span>
                  <b>Question bank only:</b> instructor-provided questions first, then published questions you can see
                </span>
              </label>
            </div>
          </fieldset>
          <p className="text-xs text-fg-subtle">Every question is labeled with where it came from. Answers stay hidden until you submit.</p>
          {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <button onClick={start} disabled={busy || !courseId} className="btn btn-primary w-full">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {engine === "auto" ? "Writing questions…" : "Assembling…"}
              </>
            ) : (
              "Start"
            )}
          </button>
        </div>
      </Sheet>
    </>
  );
}
