"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, X, Lightbulb, Clock, TrendingUp, AlertTriangle, Loader2 } from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import { CONFIDENCE_OPTIONS, LEVEL_NAMES } from "./labels";
import type { AnswerResult, Confidence } from "./types";

/** "How sure are you?" — tapping a chip locks in the answer. Metacognition feeds the scheduler. */
export function ConfidencePicker({ onPick, pending, allowSkip = true }: { onPick: (c: Confidence | null) => void; pending?: boolean; allowSkip?: boolean }) {
  return (
    <div className="animate-rise mt-3">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-fg-muted">
        <span>How sure are you?</span>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CONFIDENCE_OPTIONS.map((c) => (
          <button
            key={c.value}
            disabled={pending}
            onClick={() => onPick(c.value)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-bg px-2 py-2 text-[13px] font-semibold hover:border-brand hover:bg-brand-soft disabled:opacity-50"
          >
            <span aria-hidden>{c.emoji}</span>
            {c.label}
          </button>
        ))}
      </div>
      {allowSkip && (
        <button disabled={pending} onClick={() => onPick(null)} className="mt-2 w-full text-center text-xs text-fg-muted hover:text-fg">
          Skip rating
        </button>
      )}
    </div>
  );
}

export function HintBox({ hints, onReveal, disabled }: { hints: string[]; onReveal: () => void; disabled?: boolean }) {
  const [shown, setShown] = useState(0);
  if (!hints.length) return null;
  return (
    <div className="mt-3 space-y-2">
      {hints.slice(0, shown).map((h, i) => (
        <div key={i} className="animate-rise flex gap-2 rounded-xl bg-warning-soft px-3 py-2 text-sm">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <RichText>{h}</RichText>
        </div>
      ))}
      {shown < hints.length && !disabled && (
        <button
          onClick={() => {
            setShown((s) => s + 1);
            onReveal();
          }}
          className="flex items-center gap-1.5 text-sm font-semibold text-warning"
        >
          <Lightbulb className="h-4 w-4" />
          {shown === 0 ? "Need a hint?" : `Another hint (${shown + 1}/${hints.length})`}
        </button>
      )}
    </div>
  );
}

/** Verdict + explanation + what happens next (spacing, mastery, calibration). */
export function ResultPanel({ result, explanation, extra, preview }: { result: AnswerResult | null; explanation?: string; extra?: React.ReactNode; preview?: boolean }) {
  if (!result && !preview) return null;
  const correct = result?.correct ?? true;
  return (
    <div className="animate-rise mt-3 space-y-2">
      {result && (
        <div className={clsx("flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold", correct ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
          {correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
          {correct ? (result.score < 1 ? "Partly right" : "Correct") : "Not quite"}
          {result.xp > 0 && <span className="ml-auto rounded-full bg-bg/60 px-2 py-0.5 text-xs">+{result.xp} XP</span>}
        </div>
      )}
      {result?.feedback && <p className="text-sm text-fg-muted">{result.feedback}</p>}
      {explanation && (
        <div className="rounded-xl bg-soft px-3 py-2.5 text-[14px]">
          <RichText>{explanation}</RichText>
        </div>
      )}
      {extra}
      {result && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> Next review {result.nextReviewIn}
          </span>
          {result.levelUp && (
            <span className="flex items-center gap-1 font-semibold text-brand">
              <TrendingUp className="h-3.5 w-3.5" /> Topic now {LEVEL_NAMES[result.levelUp]}
            </span>
          )}
          {result.overconfident && (
            <span className="flex items-center gap-1 text-warning">
              <AlertTriangle className="h-3.5 w-3.5" /> You were sure — we'll bring this back sooner
            </span>
          )}
        </div>
      )}
      {preview && !result && <p className="text-xs text-fg-muted">Preview — answers aren't recorded for drafts.</p>}
    </div>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="mt-2 text-sm text-danger">{error}</p>;
}
