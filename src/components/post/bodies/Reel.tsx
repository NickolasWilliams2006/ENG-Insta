"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Pause, Play, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import { TeX } from "@/components/ui/TeX";
import type { BodyProps } from "../types";
import type { ReelPayload } from "@/lib/posts/schema";
import { toPlainText } from "@/lib/plain-text";
import { coverBackground, coverForPost } from "@/lib/media/covers";

const stripMd = (s: string) => toPlainText(s).replace(/_{3,}/g, "blank");

/**
 * A "reel" is an animated sequence of scenes (kinetic text + equations), auto-playing while on screen.
 * Narration uses the browser's built-in speech synthesis (no audio files, no external service).
 */
export function ReelBody({ post, payload: p, fullscreen, narrationDefault = false }: BodyProps<ReelPayload> & { fullscreen?: boolean; narrationDefault?: boolean }) {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [narrate, setNarrate] = useState(narrationDefault);
  const [finished, setFinished] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStart = useRef(0);
  const scenes = p.scenes;
  const dur = (i: number) => Math.max(2, Math.min(8, scenes[i]?.seconds ?? 3.5)) * 1000;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    setPlaying(visible && !userPaused && !finished);
  }, [visible, userPaused, finished]);

  const speak = useCallback(
    (i: number) => {
      if (!narrate || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const text = stripMd(scenes[i]?.text ?? "");
      if (text) {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      }
    },
    [narrate, scenes],
  );

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!playing) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      return;
    }
    speak(scene);
    timer.current = setTimeout(() => {
      if (scene < scenes.length - 1) setScene((s) => s + 1);
      else setFinished(true);
    }, dur(scene));
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, scene, speak]);

  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const go = (d: number) => {
    setFinished(false);
    setScene((s) => Math.max(0, Math.min(scenes.length - 1, s + d)));
  };
  const s = scenes[scene];
  return (
    <div className={clsx(fullscreen ? "h-full" : "")}>
      <div
        ref={ref}
        className={clsx("relative w-full select-none overflow-hidden text-white", fullscreen ? "h-full" : "aspect-[4/5] max-h-[600px]")}
        style={{
          background: coverBackground(
            coverForPost(post),
            post.course.color,
            `radial-gradient(120% 80% at 20% 0%, color-mix(in srgb, ${post.course.color} 70%, #000) 0%, #07070d 75%)`,
            0.6,
          ),
        }}
        onPointerDown={() => {
          holdStart.current = Date.now();
          setUserPaused(true);
        }}
        onPointerUp={(e) => {
          const held = Date.now() - holdStart.current > 250;
          setUserPaused(false);
          if (held) return;
          const rect = e.currentTarget.getBoundingClientRect();
          go(e.clientX - rect.left < rect.width / 3 ? -1 : 1);
        }}
        onPointerLeave={() => setUserPaused(false)}
      >
        {/* Story-style progress */}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
          {scenes.map((_, i) => (
            <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                key={`${i}-${scene}-${playing}`}
                className="h-full origin-left bg-white"
                style={
                  i < scene || (finished && i === scene)
                    ? { transform: "scaleX(1)" }
                    : i === scene
                      ? { transform: "scaleX(0)", animation: playing ? `reel-progress ${dur(i)}ms linear forwards` : undefined }
                      : { transform: "scaleX(0)" }
                }
              />
            </div>
          ))}
        </div>
        <div className="absolute right-3 top-6 z-10 flex gap-2">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => {
              e.stopPropagation();
              setNarrate((n) => !n);
            }}
            className="rounded-full bg-black/40 p-1.5 backdrop-blur"
            aria-label={narrate ? "Turn narration off" : "Turn narration on"}
          >
            {narrate ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
        <div key={scene} className="animate-kinetic absolute inset-0 flex flex-col items-center justify-center gap-5 px-8 text-center">
          {s.emoji && <div className="text-5xl drop-shadow">{s.emoji}</div>}
          <RichText className="text-[26px] font-extrabold leading-tight tracking-tight [text-shadow:0_2px_16px_rgba(0,0,0,.4)] [&_.katex]:text-white">{s.text}</RichText>
          {s.latex && (
            <div className="w-full rounded-2xl bg-white/10 px-4 py-3 text-xl backdrop-blur [&_.katex]:text-white">
              <TeX tex={s.latex} />
            </div>
          )}
        </div>
        {!playing && !finished && visible && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-black/40 p-4 backdrop-blur">
              {userPaused ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7" />}
            </span>
          </div>
        )}
        {finished && (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => {
              e.stopPropagation();
              setScene(0);
              setFinished(false);
            }}
            className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur"
          >
            <RotateCcw className="h-4 w-4" /> Replay
          </button>
        )}
        <div className="absolute bottom-3 left-4 text-[11px] font-semibold text-white/60">
          {scene + 1}/{scenes.length} · tap sides to skip · hold to pause
        </div>
      </div>
      {p.summary && !fullscreen && (
        <div className="px-4 pt-3 text-[14px]">
          <RichText>{p.summary}</RichText>
        </div>
      )}
    </div>
  );
}
