"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import type { CourseWithTopics } from "@/lib/services/study";

interface ExamInput {
  id?: string;
  courseId: string;
  name: string;
  examDate: number;
  topicIds: string[];
  difficulty: "easier" | "balanced" | "harder";
  goals: string;
}

const toLocalInput = (ts: number) => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Create or edit an exam. Picking topics focuses the feed and practice exams on them as the date nears. */
export function ExamForm({ courses, initial, onDone }: { courses: CourseWithTopics[]; initial?: ExamInput; onDone?: () => void }) {
  const router = useRouter();
  const [courseId, setCourseId] = useState(initial?.courseId ?? courses[0]?.id ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(toLocalInput(initial?.examDate ?? Date.now() + 14 * 86_400_000));
  const [topicIds, setTopicIds] = useState<string[]>(initial?.topicIds ?? []);
  const [difficulty, setDifficulty] = useState<ExamInput["difficulty"]>(initial?.difficulty ?? "balanced");
  const [goals, setGoals] = useState(initial?.goals ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const course = courses.find((c) => c.id === courseId);

  if (!courses.length) return <p className="p-4 text-sm text-fg-muted">Enroll in a course first — exams are tied to a course.</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const examDate = new Date(date).getTime();
      if (!Number.isFinite(examDate)) throw new Error("Pick a valid date");
      if (initial?.id) {
        await api(`/api/exams/${initial.id}`, { name, examDate, topicIds, difficulty, goals }, "PATCH");
        router.refresh();
      } else {
        const r = await api<{ exam: { id: string } }>("/api/exams", { courseId, name, examDate, topicIds, difficulty, goals });
        router.push(`/exams/${r.exam.id}`);
      }
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-4">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">Exam name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} placeholder="Midterm 2" className="input" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Course</span>
          <select
            value={courseId}
            disabled={!!initial?.id}
            onChange={(e) => {
              setCourseId(e.target.value);
              setTopicIds([]);
            }}
            className="input"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Date &amp; time</span>
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required className="input" />
        </label>
      </div>
      {course && course.topics.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-xs font-semibold text-fg-muted">Topics covered <span className="font-normal">(none selected = whole course)</span></legend>
          <div className="flex flex-wrap gap-2">
            {course.topics.map((t) => {
              const on = topicIds.includes(t.id);
              return (
                <button
                  type="button"
                  key={t.id}
                  data-active={on}
                  onClick={() => setTopicIds(on ? topicIds.filter((x) => x !== t.id) : [...topicIds, t.id])}
                  className="chip"
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-1 text-xs font-semibold text-fg-muted">Expected difficulty</legend>
        <div className="flex gap-2">
          {(["easier", "balanced", "harder"] as const).map((d) => (
            <button type="button" key={d} data-active={difficulty === d} onClick={() => setDifficulty(d)} className="chip capitalize">
              {d}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">Goals (optional)</span>
        <textarea value={goals} onChange={(e) => setGoals(e.target.value)} maxLength={500} rows={2} placeholder="e.g. get comfortable with radiation pressure problems" className="input resize-y" />
      </label>
      {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        {onDone && (
          <button type="button" onClick={onDone} className="btn btn-ghost">
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {initial?.id ? "Save exam" : "Create exam"}
        </button>
      </div>
    </form>
  );
}
