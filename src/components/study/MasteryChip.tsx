import clsx from "clsx";
import { LEVEL_DESCRIPTIONS, LEVEL_LABELS } from "@/lib/learning/mastery";
import type { MasteryLevel } from "@/lib/db/schema";

const TONE: Record<MasteryLevel, string> = {
  new: "bg-muted text-fg-muted",
  seen: "bg-muted text-fg",
  learning: "bg-warning-soft text-warning",
  understood: "bg-brand-soft text-brand",
  retained: "bg-success-soft text-success",
  mastered: "bg-success text-white",
};

/** Mastery level pill. Levels separate seeing, answering, understanding and remembering. */
export function MasteryChip({ level, className }: { level: MasteryLevel; className?: string }) {
  return (
    <span title={LEVEL_DESCRIPTIONS[level]} className={clsx("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold", TONE[level], className)}>
      {LEVEL_LABELS[level]}
    </span>
  );
}

export const ORIGIN_LABELS: Record<string, { label: string; className: string }> = {
  instructor: { label: "Instructor-provided", className: "bg-success-soft text-success" },
  ai: { label: "AI-generated", className: "bg-brand-soft text-brand" },
  bank: { label: "Question bank", className: "bg-muted text-fg-muted" },
  offline: { label: "Generated from your notes", className: "bg-muted text-fg-muted" },
};

export function OriginChip({ origin }: { origin: string }) {
  const o = ORIGIN_LABELS[origin] ?? ORIGIN_LABELS.bank;
  return <span className={clsx("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold", o.className)}>{o.label}</span>;
}
