"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, X, Check, ArrowDown, Eye, Brain } from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import { TeX } from "@/components/ui/TeX";
import { OptionList } from "./Questions";
import { ConfidencePicker, ResultPanel, ErrorText } from "../Interaction";
import type { BodyProps } from "../types";
import type {
  ConceptPayload,
  EquationPayload,
  MistakePayload,
  CarouselPayload,
  DiagramPayload,
  VideoPayload,
} from "@/lib/posts/schema";
import { coverBackground, coverForPost } from "@/lib/media/covers";

export function gradientFor(color: string) {
  return `linear-gradient(155deg, ${color} 0%, color-mix(in srgb, ${color} 55%, #120a2a) 100%)`;
}

function ReadMore({ children, label = "Read more" }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="animate-rise space-y-2">{children}</div>
  ) : (
    <button onClick={() => setOpen(true)} className="text-sm font-semibold text-fg-muted hover:text-fg">
      {label}
    </button>
  );
}

export function ConceptBody({ post, payload: p, answer, preview }: BodyProps<ConceptPayload>) {
  const [sel, setSel] = useState<number | null>(null);
  const [localReveal, setLocalReveal] = useState(false);
  const revealed = !!answer.result || localReveal;
  return (
    <div>
      <div
        className="flex aspect-[4/5] max-h-[560px] w-full flex-col justify-center gap-5 px-7 py-8 text-white sm:aspect-square"
        style={{ background: coverBackground(coverForPost(post), post.course.color, gradientFor(post.course.color), 0.5) }}
      >
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">{post.topic?.name ?? post.course.name}</div>
        <RichText className="text-[25px] font-extrabold leading-tight tracking-tight [&_.katex]:text-white">{p.headline}</RichText>
        <ul className="space-y-2.5">
          {p.points.map((pt, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-snug text-white/95">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" />
              <RichText className="min-w-0 flex-1">{pt}</RichText>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3 px-4 pt-3">
        <ReadMore label="Read the explanation">
          <RichText className="text-[14px]">{p.explanation}</RichText>
          {p.example && (
            <div className="rounded-xl bg-soft px-3 py-2 text-[14px]">
              <div className="mb-1 text-xs font-bold text-brand">Example</div>
              <RichText>{p.example}</RichText>
            </div>
          )}
          {p.realWorld && (
            <div className="rounded-xl bg-soft px-3 py-2 text-[14px]">
              <div className="mb-1 text-xs font-bold text-brand">In the real world</div>
              <RichText>{p.realWorld}</RichText>
            </div>
          )}
        </ReadMore>
        {p.check && (
          <div className="rounded-2xl border border-line-soft p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand">
              <Brain className="h-3.5 w-3.5" /> Quick check
            </div>
            <RichText className="mb-3 text-[15px] font-semibold">{p.check.question}</RichText>
            <OptionList options={p.check.options} selected={sel} correctIndex={revealed ? p.check.correctIndex : null} revealed={revealed} onSelect={setSel} />
            {!revealed && sel !== null && (
              <ConfidencePicker onPick={(c) => (preview ? setLocalReveal(true) : answer.submit({ selected: sel, confidence: c }))} pending={answer.pending} />
            )}
            <ErrorText error={answer.error} />
            {revealed && <ResultPanel result={answer.result} explanation={p.check.explanation} preview={preview} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** Equation card with a built-in active-recall test (hide the formula, recall it, self-rate). */
export function EquationBody({ post, payload: p, answer, preview }: BodyProps<EquationPayload>) {
  const [testing, setTesting] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hidden = testing && !revealed;
  return (
    <div>
      <div className="relative flex aspect-[4/3] max-h-[460px] w-full flex-col items-center justify-center gap-4 px-6 py-8 text-white" style={{ background: coverBackground(coverForPost(post), "#1e1b4b", "radial-gradient(120% 90% at 30% 10%, #1e1b4b 0%, #0b0b17 70%)", 0.32) }}>
        <div className="text-center text-[12px] font-bold uppercase tracking-[0.2em] text-white/60">{p.name}</div>
        <div className={clsx("w-full text-center text-[1.6rem] transition [&_.katex]:text-white", hidden && "select-none blur-xl")} aria-hidden={hidden}>
          <TeX tex={p.latex} />
        </div>
        {hidden && (
          <button onClick={() => setRevealed(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
            <span className="text-[15px] font-semibold">Write it down from memory, then tap to check</span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold backdrop-blur">
              <Eye className="h-4 w-4" /> Reveal
            </span>
          </button>
        )}
        <div className="absolute bottom-3 right-3 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70" style={{ borderColor: post.course.color }}>
          {post.course.emoji} {post.course.code || post.course.name}
        </div>
      </div>
      <div className="space-y-3 px-4 pt-3">
        {!testing && !answer.result && !preview && (
          <button onClick={() => setTesting(true)} className="btn btn-secondary btn-sm">
            <Brain className="h-4 w-4" /> Test yourself on this equation
          </button>
        )}
        {testing && revealed && !answer.result && (
          <div className="animate-rise">
            <div className="mb-2 text-xs font-semibold text-fg-muted">Did you recall it correctly?</div>
            <div className="grid grid-cols-4 gap-2">
              {(["again", "hard", "good", "easy"] as const).map((r) => (
                <button key={r} disabled={answer.pending} onClick={() => answer.submit({ selfRating: r })} className="btn btn-secondary btn-sm capitalize">
                  {r === "again" ? "Missed" : r}
                </button>
              ))}
            </div>
          </div>
        )}
        <ErrorText error={answer.error} />
        {answer.result && <ResultPanel result={answer.result} />}
        <div className={clsx("space-y-1.5 rounded-xl bg-soft p-3", hidden && "hidden")}>
          {p.variables.map((v, i) => (
            <div key={i} className="flex items-baseline gap-2 text-[14px]">
              <span className="min-w-12 text-center">
                <TeX tex={v.symbol} display={false} />
              </span>
              <span className="text-fg-muted">—</span>
              <span className="flex-1">
                <RichText inline>{v.meaning}</RichText>
                {v.units && <span className="ml-1 text-fg-muted">[{v.units}]</span>}
              </span>
            </div>
          ))}
        </div>
        <ReadMore label="When to use it & pitfalls">
          <RichText className="text-[14px]">{p.explanation}</RichText>
          {p.whenToUse && (
            <div className="text-[14px]">
              <span className="font-bold">When to use: </span>
              <RichText inline>{p.whenToUse}</RichText>
            </div>
          )}
          {p.pitfalls && (
            <div className="flex gap-2 rounded-xl bg-warning-soft px-3 py-2 text-[14px]">
              <span>⚠️</span>
              <RichText className="flex-1">{p.pitfalls}</RichText>
            </div>
          )}
        </ReadMore>
      </div>
    </div>
  );
}

export function MistakeBody({ payload: p }: BodyProps<MistakePayload>) {
  return (
    <div className="space-y-3 bg-soft px-4 py-5 sm:px-5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-brand">Common mistake</div>
      <div className="rounded-2xl border border-danger/30 bg-danger-soft p-4">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-danger">
          <X className="h-4 w-4" /> Wrong
        </div>
        <RichText className="text-[15px] line-through decoration-danger/50 decoration-2">{p.wrong}</RichText>
      </div>
      <div className="flex justify-center text-fg-subtle">
        <ArrowDown className="h-5 w-5" />
      </div>
      <div className="rounded-2xl border border-success/30 bg-success-soft p-4">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-success">
          <Check className="h-4 w-4" /> Right
        </div>
        <RichText className="text-[15px] font-semibold">{p.right}</RichText>
      </div>
      <div className="text-[14px]">
        <span className="font-bold">Why: </span>
        <RichText inline>{p.why}</RichText>
      </div>
      {p.tip && <div className="rounded-xl bg-brand-soft px-3 py-2 text-[14px]">💡 <RichText inline>{p.tip}</RichText></div>}
    </div>
  );
}

/** Instagram-style swipeable carousel with dots and a slide counter. */
export function CarouselBody({ post, payload: p }: BodyProps<CarouselPayload>) {
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const go = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: "smooth" });
  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex aspect-[4/5] max-h-[560px] snap-x snap-mandatory overflow-x-auto sm:aspect-square"
      >
        {p.slides.map((s, i) => (
          <div
            key={i}
            className="flex w-full shrink-0 snap-center flex-col justify-center gap-4 px-8 py-10 text-white"
            style={{ background: i === 0 ? gradientFor(post.course.color) : `linear-gradient(160deg, color-mix(in srgb, ${post.course.color} 30%, #111827), #0b0b17)` }}
          >
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
              {i + 1} / {p.slides.length}
            </div>
            <RichText className="text-[22px] font-extrabold leading-tight [&_.katex]:text-white">{s.title}</RichText>
            <RichText className="text-[15px] leading-relaxed text-white/90 [&_.katex]:text-white">{s.body}</RichText>
          </div>
        ))}
      </div>
      <div className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
        {idx + 1}/{p.slides.length}
      </div>
      {idx > 0 && (
        <button onClick={() => go(idx - 1)} className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-1 text-black shadow sm:block" aria-label="Previous slide">
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}
      {idx < p.slides.length - 1 && (
        <button onClick={() => go(idx + 1)} className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-1 text-black shadow sm:block" aria-label="Next slide">
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
      <div className="flex justify-center gap-1 pt-3">
        {p.slides.map((_, i) => (
          <span key={i} className={clsx("h-1.5 w-1.5 rounded-full transition", i === idx ? "bg-brand" : "bg-line")} />
        ))}
      </div>
    </div>
  );
}

type CompiledExpr = { evaluate: (scope: { x: number }) => unknown };

/** Function plot rendered to SVG. Expressions are compiled with mathjs (loaded on demand). */
function Plot({ p }: { p: Extract<DiagramPayload, { kind: "plot" }> }) {
  const [compiled, setCompiled] = useState<(CompiledExpr | null)[] | null>(null);
  useEffect(() => {
    let alive = true;
    import("mathjs").then(({ compile }) => {
      if (!alive) return;
      setCompiled(
        p.expressions.map((e) => {
          try {
            return compile(e.expr) as CompiledExpr;
          } catch {
            return null;
          }
        }),
      );
    });
    return () => {
      alive = false;
    };
  }, [p.expressions]);

  const W = 520,
    H = 360,
    pad = 36;
  const series = useMemo(() => {
    if (!compiled) return null;
    const N = 240;
    return compiled.map((c) => {
      if (!c) return [];
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i <= N; i++) {
        const x = p.xMin + ((p.xMax - p.xMin) * i) / N;
        try {
          const y = Number(c.evaluate({ x }));
          pts.push({ x, y: Number.isFinite(y) ? y : NaN });
        } catch {
          pts.push({ x, y: NaN });
        }
      }
      return pts;
    });
  }, [compiled, p.xMin, p.xMax]);

  if (!series) return <div className="skeleton aspect-[13/9] w-full rounded-xl" />;
  const ys = series.flat().map((q) => q.y).filter(Number.isFinite).concat((p.points ?? []).map((q) => q.y));
  const yMin = p.yMin ?? Math.min(0, ...ys);
  const yMax = p.yMax ?? Math.max(0.0001, ...ys);
  const sx = (x: number) => pad + ((x - p.xMin) / (p.xMax - p.xMin)) * (W - pad * 1.5);
  const sy = (y: number) => H - pad - ((y - yMin) / (yMax - yMin || 1)) * (H - pad * 1.6);
  const colors = ["var(--brand)", "#db2777", "#f59e0b", "#0891b2"];
  const ticks = (a: number, b: number) => Array.from({ length: 5 }, (_, i) => a + ((b - a) * i) / 4);
  const fmt = (v: number) => (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0) ? v.toExponential(0) : String(Number(v.toPrecision(3))));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Plot of ${p.expressions.map((e) => e.label ?? e.expr).join(", ")}`}>
      {ticks(yMin, yMax).map((t, i) => (
        <g key={`y${i}`}>
          <line x1={pad} x2={W - pad / 2} y1={sy(t)} y2={sy(t)} stroke="var(--border-soft)" />
          <text x={pad - 6} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">
            {fmt(t)}
          </text>
        </g>
      ))}
      {ticks(p.xMin, p.xMax).map((t, i) => (
        <text key={`x${i}`} x={sx(t)} y={H - pad + 16} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">
          {fmt(t)}
        </text>
      ))}
      {yMin < 0 && yMax > 0 && <line x1={pad} x2={W - pad / 2} y1={sy(0)} y2={sy(0)} stroke="var(--fg-subtle)" />}
      {p.xMin < 0 && p.xMax > 0 && <line x1={sx(0)} x2={sx(0)} y1={pad / 2} y2={H - pad} stroke="var(--fg-subtle)" />}
      {series.map((pts, si) => {
        let d = "";
        let pen = false;
        for (const q of pts) {
          if (!Number.isFinite(q.y) || q.y < yMin - (yMax - yMin) || q.y > yMax + (yMax - yMin)) {
            pen = false;
            continue;
          }
          d += `${pen ? "L" : "M"}${sx(q.x).toFixed(1)},${sy(Math.max(yMin, Math.min(yMax, q.y))).toFixed(1)}`;
          pen = true;
        }
        return <path key={si} d={d} fill="none" stroke={colors[si % 4]} strokeWidth={2.5} strokeLinejoin="round" />;
      })}
      {(p.points ?? []).map((q, i) => (
        <g key={i}>
          <circle cx={sx(q.x)} cy={sy(q.y)} r={4.5} fill="var(--bg)" stroke="var(--fg)" strokeWidth={2} />
          {q.label && (
            <text x={sx(q.x) + 7} y={sy(q.y) - 7} fontSize="12" fontWeight={600} fill="var(--fg)">
              {q.label}
            </text>
          )}
        </g>
      ))}
      {p.expressions.map((e, i) => (
        <g key={`l${i}`} transform={`translate(${pad + 8 + i * 130}, 14)`}>
          <rect width={14} height={3} y={4} fill={colors[i % 4]} rx={1.5} />
          <text x={20} y={10} fontSize="12" fill="var(--fg)">
            {(e.label ?? e.expr).slice(0, 16)}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function DiagramBody({ post, payload: p }: BodyProps<DiagramPayload>) {
  return (
    <div className="space-y-3 px-4 py-5 sm:px-5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-brand">Visual</div>
      {p.kind === "plot" && (
        <div className="rounded-2xl border border-line-soft bg-bg p-2">
          <Plot p={p} />
        </div>
      )}
      {p.kind === "flow" && (
        <ol className="space-y-0">
          {p.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: post.course.color }}>
                  {i + 1}
                </span>
                {i < p.steps.length - 1 && <span className="w-0.5 flex-1 bg-line" />}
              </div>
              <div className="pb-4">
                <RichText className="text-[15px] font-semibold">{s.title}</RichText>
                {s.detail && <RichText className="text-[13px] text-fg-muted">{s.detail}</RichText>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {p.kind === "compare" && (
        <div className="grid grid-cols-2 gap-2">
          {[p.left, p.right].map((side, i) => (
            <div key={i} className="rounded-2xl border border-line-soft p-3" style={{ background: i === 0 ? `color-mix(in srgb, ${post.course.color} 10%, var(--bg))` : "var(--bg-soft)" }}>
              <RichText className="mb-2 text-[15px] font-bold">{side.title}</RichText>
              <ul className="space-y-1.5">
                {side.points.map((pt, j) => (
                  <li key={j} className="text-[13px] leading-snug">
                    <RichText>{pt}</RichText>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {p.kind === "svg" &&
        (post.origin === "sample" ? (
          // Hand-authored SVG is only rendered for trusted sample-library content.
          <div className="rounded-2xl border border-line-soft bg-white p-3 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: p.svg }} />
        ) : (
          <div className="rounded-xl bg-soft p-3 text-sm text-fg-muted">Custom diagrams are only shown for verified library content.</div>
        ))}
      <RichText className="text-[14px]">{p.explanation}</RichText>
    </div>
  );
}

export function VideoBody({ payload: p }: BodyProps<VideoPayload>) {
  return (
    <div>
      <video src={p.src} poster={p.poster} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
      {p.transcript && (
        <details className="px-4 pt-3 text-sm">
          <summary className="cursor-pointer font-semibold">Transcript</summary>
          <p className="mt-1 whitespace-pre-wrap text-fg-muted">{p.transcript}</p>
        </details>
      )}
    </div>
  );
}
