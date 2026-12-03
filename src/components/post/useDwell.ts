"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/client/telemetry";

/** Records an impression when a card is ≥50% visible, and dwell time when it leaves the viewport. */
export function useDwell(postId: string, enabled: boolean, opts: { isQuestion: boolean; answered: () => boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const answeredRef = useRef(opts.answered);
  answeredRef.current = opts.answered;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let since: number | null = null;
    let impressed = false;
    const end = () => {
      if (since === null) return;
      const ms = performance.now() - since;
      since = null;
      if (ms > 800) track(postId, "dwell", ms);
      if (opts.isQuestion && ms < 1500 && !answeredRef.current()) track(postId, "skip", ms);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.5) {
          if (!impressed) {
            impressed = true;
            track(postId, "impression");
          }
          if (since === null) since = performance.now();
        } else end();
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(el);
    const onHide = () => document.visibilityState === "hidden" && end();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      end();
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [postId, enabled, opts.isQuestion]);
  return ref;
}
