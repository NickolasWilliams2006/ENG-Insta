import Link from "next/link";
import clsx from "clsx";
import { RotateCcw } from "lucide-react";

export interface StoryExam {
  id: string;
  name: string;
  daysUntil: number;
  course?: { emoji: string; color: string; code: string; name: string };
}

/** Instagram-style story rail: due reviews, exam countdowns, and course shortcuts. */
export function Stories({ due, exams, courses }: { due: number; exams: StoryExam[]; courses: { id: string; emoji: string; code: string; name: string; color: string }[] }) {
  return (
    <div className="no-scrollbar flex gap-4 overflow-x-auto px-3 py-3 sm:px-0">
      <Link href="/study/review" className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
        <span className={clsx("story-ring", !due && "seen")}>
          <span className="story-inner">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
              {due ? <span className="text-lg font-extrabold">{due > 99 ? "99+" : due}</span> : <RotateCcw className="h-6 w-6" />}
            </span>
          </span>
        </span>
        <span className="w-full truncate text-center text-[11px]">{due ? "Reviews due" : "Reviews"}</span>
      </Link>
      {exams.map((e) => {
        const d = Math.ceil(e.daysUntil);
        return (
          <Link key={e.id} href={`/exams/${e.id}`} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <span className={clsx("story-ring", d > 14 && "seen")}>
              <span className="story-inner">
                <span
                  className="flex h-14 w-14 flex-col items-center justify-center rounded-full text-white"
                  style={{ background: `linear-gradient(140deg, ${e.course?.color ?? "#7c3aed"}, #111)` }}
                >
                  <span className="text-lg font-extrabold leading-none">{d <= 0 ? "!" : d}</span>
                  <span className="text-[9px] font-semibold uppercase tracking-wide opacity-80">{d <= 0 ? "today" : d === 1 ? "day" : "days"}</span>
                </span>
              </span>
            </span>
            <span className="w-full truncate text-center text-[11px]">{e.name}</span>
          </Link>
        );
      })}
      {courses.map((c) => (
        <Link key={c.id} href={`/?course=${c.id}`} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <span className="story-ring seen">
            <span className="story-inner">
              <span className="flex h-14 w-14 items-center justify-center rounded-full text-2xl" style={{ background: `color-mix(in srgb, ${c.color} 18%, var(--bg-soft))` }}>
                {c.emoji}
              </span>
            </span>
          </span>
          <span className="w-full truncate text-center text-[11px]">{c.code || c.name}</span>
        </Link>
      ))}
    </div>
  );
}
