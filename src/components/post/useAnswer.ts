"use client";

import { useCallback, useRef, useState } from "react";
import { api, tzOffset } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { BADGE_LABELS, LEVEL_NAMES } from "./labels";
import type { AnswerBody, AnswerResult } from "./types";

/**
 * Submits an answer to the server (which grades it — answers are never trusted from the client),
 * then surfaces XP, level-ups and badges. In preview mode it grades nothing and records nothing.
 */
export function useAnswer(postId: string, opts: { preview?: boolean; context?: "feed" | "review" | "challenge"; challengeId?: string; onAnswered?: (r: AnswerResult) => void } = {}) {
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hints = useRef(0);
  const started = useRef(Date.now());
  const toast = useToast();

  const useHint = useCallback(() => {
    hints.current += 1;
    if (!opts.preview) navigator.sendBeacon?.("/api/events", new Blob([JSON.stringify({ events: [{ postId, kind: "hint", value: hints.current }] })], { type: "application/json" }));
  }, [postId, opts.preview]);

  const submit = useCallback(
    async (body: AnswerBody): Promise<AnswerResult | null> => {
      if (opts.preview) return null;
      setPending(true);
      setError(null);
      try {
        const r = await api<AnswerResult>(`/api/posts/${postId}/answer`, {
          ...body,
          confidence: body.confidence ?? null,
          hintsUsed: body.hintsUsed ?? hints.current,
          timeMs: Math.min(3_600_000, Date.now() - started.current),
          context: opts.context ?? "feed",
          challengeId: opts.challengeId,
          tzOffset: tzOffset(),
        });
        setResult(r);
        if (r.xp > 0) toast(`+${r.xp} XP`, "xp");
        if (r.levelUp) toast(`Topic level up → ${LEVEL_NAMES[r.levelUp] ?? r.levelUp}`, "success");
        for (const b of r.newBadges) toast(`Badge unlocked: ${BADGE_LABELS[b] ?? b}`, "success");
        if (r.goal?.justMet) toast(`Daily goal reached · ${r.goal.streak}-day streak 🔥`, "success");
        opts.onAnswered?.(r);
        return r;
      } catch (e) {
        setError((e as Error).message);
        return null;
      } finally {
        setPending(false);
      }
    },
    [postId, opts, toast],
  );

  return { result, pending, error, submit, useHint, hintsUsed: () => hints.current, preview: !!opts.preview };
}
