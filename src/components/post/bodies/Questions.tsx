"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { Check, X, ChevronDown, RotateCcw, Hand } from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import { ConfidencePicker, HintBox, ResultPanel, ErrorText } from "../Interaction";
import type { BodyProps, Confidence } from "../types";
import type {
  McqPayload,
  TrueFalsePayload,
  FillBlankPayload,
  NumericPayload,
  FlashcardPayload,
  ChallengePayload,
} from "@/lib/posts/schema";

const LETTERS = "ABCDEF";

export function QuestionShell({ label, children, tone = "soft" }: { label: string; children: React.ReactNode; tone?: "soft" | "plain" }) {
  return (
    <div className={clsx("px-4 py-5 sm:px-5", tone === "soft" && "bg-soft")}>
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-brand">{label}</div>
      {children}
    </div>
  );
}

/** Option list shared by MCQ, challenges and quick checks. */
export function OptionList({
  options,
  selected,
  correctIndex,
  revealed,
  onSelect,
  optionExplanations,
  disabled,
}: {
  options: string[];
  selected: number | null;
  correctIndex: number | null;
  revealed: boolean;
  onSelect: (i: number) => void;
  optionExplanations?: string[];
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2" role="radiogroup">
      {options.map((opt, i) => {
        const isSel = selected === i;
        const isCorrect = revealed && correctIndex === i;
        const isWrong = revealed && isSel && correctIndex !== i;
        return (
          <div key={i}>
            <button
              role="radio"
              aria-checked={isSel}
              disabled={disabled || revealed}
              onClick={() => onSelect(i)}
              className={clsx(
                "flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] transition",
                !revealed && isSel && "border-brand bg-brand-soft",
                !revealed && !isSel && "border-line bg-bg hover:border-fg-subtle",
                isCorrect && "border-success bg-success-soft",
                isWrong && "animate-shake border-danger bg-danger-soft",
                revealed && !isCorrect && !isWrong && "border-line-soft bg-bg opacity-60",
              )}
            >
              <span
                className={clsx(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isCorrect ? "bg-success text-white" : isWrong ? "bg-danger text-white" : isSel ? "bg-brand text-white" : "bg-muted text-fg-muted",
                )}
              >
                {isCorrect ? <Check className="h-3.5 w-3.5" /> : isWrong ? <X className="h-3.5 w-3.5" /> : LETTERS[i]}
              </span>
              <RichText className="min-w-0 flex-1">{opt}</RichText>
            </button>
            {revealed && optionExplanations?.[i] && (isSel || isCorrect) && (
              <div className="ml-9 mt-1 text-[13px] text-fg-muted">
                <RichText>{optionExplanations[i]}</RichText>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DontKnow({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={onClick} className="text-sm font-semibold text-fg-muted hover:text-fg">
      I don&apos;t know — show me
    </button>
  );
}

export function McqBody({ payload: p, answer, preview }: BodyProps<McqPayload>) {
  const [selected, setSelected] = useState<number | null>(null);
  const [localReveal, setLocalReveal] = useState(false);
  const revealed = !!answer.result || localReveal;
  const pick = (c: Confidence | null) => {
    if (preview) return setLocalReveal(true);
    if (selected !== null) answer.submit({ selected, confidence: c });
  };
  return (
    <QuestionShell label="Multiple choice">
      <RichText className="mb-4 text-[17px] font-semibold leading-snug">{p.question}</RichText>
      <OptionList options={p.options} selected={selected} correctIndex={revealed ? p.correctIndex : null} revealed={revealed} onSelect={setSelected} optionExplanations={p.optionExplanations} />
      {!revealed && selected === null && (
        <div className="mt-3 flex items-center justify-between">
          {p.hint ? <HintBox hints={[p.hint]} onReveal={answer.useHint} /> : <span />}
          <DontKnow disabled={answer.pending} onClick={() => (preview ? setLocalReveal(true) : answer.submit({ dontKnow: true }))} />
        </div>
      )}
      {!revealed && selected !== null && <ConfidencePicker onPick={pick} pending={answer.pending} />}
      <ErrorText error={answer.error} />
      {revealed && <ResultPanel result={answer.result} explanation={p.explanation} preview={preview} />}
    </QuestionShell>
  );
}

/** Swipe right for TRUE, left for FALSE (buttons too, for keyboard and accessibility). */
export function TrueFalseBody({ payload: p, answer, preview, post }: BodyProps<TrueFalsePayload>) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [localReveal, setLocalReveal] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const revealed = !!answer.result || localReveal;
  const decided = choice !== null;

  const onDown = (e: React.PointerEvent) => {
    if (decided) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || decided) return;
    const ddx = e.clientX - start.current.x;
    if (Math.abs(e.clientY - start.current.y) > Math.abs(ddx) * 1.5 && Math.abs(ddx) < 10) return; // vertical scroll
    setDx(ddx);
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (dx > 90) setChoice(true);
    else if (dx < -90) setChoice(false);
    setDx(0);
  };
  const pick = (c: Confidence | null) => {
    if (preview) return setLocalReveal(true);
    if (choice !== null) answer.submit({ boolean: choice, confidence: c });
  };
  const tint = dx > 0 ? Math.min(1, dx / 120) : 0;
  const tintF = dx < 0 ? Math.min(1, -dx / 120) : 0;
  return (
    <QuestionShell label="True or false · swipe">
      <div className="relative select-none touch-pan-y">
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className={clsx(
            "relative cursor-grab overflow-hidden rounded-2xl border-2 px-5 py-8 text-center shadow-sm active:cursor-grabbing",
            revealed ? (answer.result?.correct ?? choice === p.answer ? "border-success" : "border-danger") : decided ? "border-brand" : "border-line",
          )}
          style={{
            transform: `translateX(${dx}px) rotate(${dx / 18}deg)`,
            transition: dragging ? "none" : "transform 0.25s ease",
            background: `linear-gradient(135deg, color-mix(in srgb, ${post.course.color} 10%, var(--bg-elev)), var(--bg-elev))`,
          }}
        >
          <span className="pointer-events-none absolute left-4 top-3 rounded-md border-2 border-success px-2 text-sm font-black text-success" style={{ opacity: tint, transform: "rotate(-12deg)" }}>
            TRUE
          </span>
          <span className="pointer-events-none absolute right-4 top-3 rounded-md border-2 border-danger px-2 text-sm font-black text-danger" style={{ opacity: tintF, transform: "rotate(12deg)" }}>
            FALSE
          </span>
          <RichText className="text-[18px] font-semibold leading-snug">{p.statement}</RichText>
          {decided && !revealed && <div className="mt-3 text-sm font-bold text-brand">You said {choice ? "TRUE" : "FALSE"}</div>}
          {revealed && (
            <div className={clsx("mt-3 text-sm font-bold", p.answer ? "text-success" : "text-danger")}>It&apos;s {p.answer ? "TRUE" : "FALSE"}</div>
          )}
        </div>
      </div>
      {!decided && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button onClick={() => setChoice(false)} className="btn border border-danger/40 text-danger hover:bg-danger-soft">
              <X className="h-4 w-4" /> False
            </button>
            <button onClick={() => setChoice(true)} className="btn border border-success/40 text-success hover:bg-success-soft">
              <Check className="h-4 w-4" /> True
            </button>
          </div>
          <p className="mt-2 flex items-center justify-center gap-1 text-xs text-fg-subtle">
            <Hand className="h-3.5 w-3.5" /> Swipe the card right for true, left for false
          </p>
        </>
      )}
      {decided && !revealed && (
        <>
          <ConfidencePicker onPick={pick} pending={answer.pending} />
          <button onClick={() => setChoice(null)} className="mt-1 flex w-full items-center justify-center gap-1 text-xs text-fg-muted">
            <RotateCcw className="h-3 w-3" /> Change answer
          </button>
        </>
      )}
      <ErrorText error={answer.error} />
      {revealed && <ResultPanel result={answer.result} explanation={p.explanation} preview={preview} />}
    </QuestionShell>
  );
}

function TypedAnswer({
  placeholder,
  units,
  onCheck,
  disabled,
  inputMode,
}: {
  placeholder: string;
  units?: string;
  onCheck: (v: string) => void;
  disabled?: boolean;
  inputMode?: "text" | "decimal";
}) {
  const [v, setV] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onCheck(v.trim());
      }}
    >
      <div className="relative flex-1">
        <input
          value={v}
          onChange={(e) => setV(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete="off"
          className="input pr-16"
          aria-label="Your answer"
        />
        {units && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-fg-muted">{units}</span>}
      </div>
      <button className="btn btn-primary" disabled={disabled || !v.trim()}>
        Check
      </button>
    </form>
  );
}

export function FillBlankBody({ payload: p, answer, preview }: BodyProps<FillBlankPayload>) {
  const [typed, setTyped] = useState<string | null>(null);
  const [localReveal, setLocalReveal] = useState(false);
  const revealed = !!answer.result || localReveal;
  const display = p.text.replace("____", revealed ? `**${p.answers[0]}**` : "\\_\\_\\_\\_\\_\\_");
  return (
    <QuestionShell label="Fill in the blank">
      <RichText className="mb-4 text-[17px] font-semibold leading-snug">{display}</RichText>
      {!revealed && typed === null && (
        <>
          <TypedAnswer placeholder="Type the missing term" onCheck={setTyped} />
          <div className="mt-3 flex items-center justify-between">
            {p.hint ? <HintBox hints={[p.hint]} onReveal={answer.useHint} /> : <span />}
            <DontKnow disabled={answer.pending} onClick={() => (preview ? setLocalReveal(true) : answer.submit({ dontKnow: true }))} />
          </div>
        </>
      )}
      {!revealed && typed !== null && (
        <>
          <p className="text-sm">
            Your answer: <strong>{typed}</strong>
          </p>
          <ConfidencePicker onPick={(c) => (preview ? setLocalReveal(true) : answer.submit({ text: typed, confidence: c }))} pending={answer.pending} />
        </>
      )}
      <ErrorText error={answer.error} />
      {revealed && (
        <ResultPanel
          result={answer.result}
          explanation={p.explanation}
          preview={preview}
          extra={p.answers.length > 1 ? <p className="text-xs text-fg-muted">Also accepted: {p.answers.slice(1).join(", ")}</p> : null}
        />
      )}
    </QuestionShell>
  );
}

export function StepList({ steps, initial = 0, label = "Step-by-step solution" }: { steps: string[]; initial?: number; label?: string }) {
  const [shown, setShown] = useState(initial);
  if (!steps.length) return null;
  return (
    <div className="rounded-xl border border-line-soft">
      <div className="flex items-center justify-between px-3 py-2 text-sm font-bold">
        {label}
        <span className="text-xs font-normal text-fg-muted">
          {shown}/{steps.length}
        </span>
      </div>
      <ol className="space-y-2 px-3 pb-3">
        {steps.slice(0, shown).map((s, i) => (
          <li key={i} className="animate-rise flex gap-2 text-[14px]">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">{i + 1}</span>
            <RichText className="min-w-0 flex-1">{s}</RichText>
          </li>
        ))}
      </ol>
      {shown < steps.length && (
        <div className="flex gap-2 border-t border-line-soft p-2">
          <button onClick={() => setShown((s) => s + 1)} className="btn btn-secondary btn-sm flex-1">
            <ChevronDown className="h-4 w-4" /> Next step
          </button>
          <button onClick={() => setShown(steps.length)} className="btn btn-ghost btn-sm">
            Show all
          </button>
        </div>
      )}
    </div>
  );
}

export function NumericBody({ payload: p, answer, preview }: BodyProps<NumericPayload>) {
  const [typed, setTyped] = useState<string | null>(null);
  const [localReveal, setLocalReveal] = useState(false);
  const revealed = !!answer.result || localReveal;
  const hints = [...(p.hint ? [p.hint] : []), ...(p.steps.length > 1 ? [`First step: ${p.steps[0]}`] : [])];
  return (
    <QuestionShell label="Calculation">
      <RichText className="mb-4 text-[17px] font-semibold leading-snug">{p.question}</RichText>
      {!revealed && typed === null && (
        <>
          <TypedAnswer placeholder="Your answer (e.g. 2.5e-3)" units={p.units} inputMode="text" onCheck={setTyped} />
          <div className="mt-3 flex items-start justify-between gap-3">
            <HintBox hints={hints} onReveal={answer.useHint} />
            <DontKnow disabled={answer.pending} onClick={() => (preview ? setLocalReveal(true) : answer.submit({ dontKnow: true }))} />
          </div>
        </>
      )}
      {!revealed && typed !== null && (
        <>
          <p className="text-sm">
            Your answer: <strong>{typed}</strong> {p.units}
          </p>
          <ConfidencePicker onPick={(c) => (preview ? setLocalReveal(true) : answer.submit({ text: typed, confidence: c }))} pending={answer.pending} />
        </>
      )}
      <ErrorText error={answer.error} />
      {revealed && (
        <ResultPanel
          result={answer.result}
          preview={preview}
          extra={
            <div className="space-y-2">
              <p className="text-sm">
                Answer:{" "}
                <strong>
                  {formatNumber(p.answer)} {p.units}
                </strong>
              </p>
              <StepList steps={p.steps} initial={answer.result?.correct ? p.steps.length : 1} />
              {p.commonMistakes?.length ? (
                <details className="rounded-xl bg-warning-soft px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-semibold">Common mistakes</summary>
                  <ul className="mt-1 space-y-1">
                    {p.commonMistakes.map((m, i) => (
                      <li key={i}>
                        <strong>{formatNumber(m.answer)}</strong> — <RichText inline>{m.explanation}</RichText>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          }
        />
      )}
    </QuestionShell>
  );
}

export function formatNumber(n: number) {
  if (n === 0) return "0";
  const a = Math.abs(n);
  if (a >= 1e5 || a < 1e-3) return n.toExponential(3).replace(/\.?0+e/, "e");
  return String(Number(n.toPrecision(5)));
}

/** Tap to flip; then rate recall (or swipe: right = got it, left = again). */
export function FlashcardBody({ payload: p, answer, preview, post }: BodyProps<FlashcardPayload>) {
  const [flipped, setFlipped] = useState(false);
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  const done = !!answer.result;
  const rate = (r: "again" | "hard" | "good" | "easy") => {
    if (preview || done || answer.pending) return;
    answer.submit({ selfRating: r });
  };
  const color = post.course.color;
  return (
    <div className="px-4 py-5 sm:px-5" style={{ background: `color-mix(in srgb, ${color} 8%, var(--bg-soft))` }}>
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-brand">Flashcard</div>
      <div
        className={clsx("flip mx-auto aspect-[4/3] w-full max-w-md select-none touch-pan-y", flipped && "flipped")}
        onPointerDown={(e) => {
          if (flipped && !done) start.current = e.clientX;
        }}
        onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
        onPointerUp={() => {
          if (start.current !== null) {
            if (dx > 90) rate("good");
            else if (dx < -90) rate("again");
          }
          start.current = null;
          setDx(0);
        }}
        style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 20}deg)` : undefined, transition: dx ? "none" : "transform .25s" }}
      >
        <div className="flip-inner h-full">
          <button
            onClick={() => setFlipped(true)}
            className="flip-face flex flex-col items-center justify-center rounded-2xl p-6 text-center text-white shadow-lg"
            style={{ background: `linear-gradient(150deg, ${color}, color-mix(in srgb, ${color} 45%, #0b0b1a))` }}
            aria-label="Flip card"
          >
            <RichText className="text-[19px] font-bold leading-snug [&_.katex]:text-white">{p.front}</RichText>
            <span className="mt-4 text-xs font-semibold uppercase tracking-wider text-white/70">Tap to reveal</span>
          </button>
          <div className="flip-face flip-back flex flex-col justify-center overflow-y-auto rounded-2xl border border-line bg-elev p-6 text-center shadow-lg">
            <RichText className="text-[16px] leading-snug">{p.back}</RichText>
            {dx !== 0 && (
              <div className={clsx("mt-3 text-sm font-black", dx > 0 ? "text-success" : "text-danger")}>{dx > 0 ? "GOT IT" : "AGAIN"}</div>
            )}
          </div>
        </div>
      </div>
      {!flipped && p.hint && (
        <div className="mx-auto mt-3 max-w-md">
          <HintBox hints={[p.hint]} onReveal={answer.useHint} />
        </div>
      )}
      {flipped && !done && !preview && (
        <div className="animate-rise mx-auto mt-4 max-w-md">
          <div className="mb-2 text-center text-xs font-semibold text-fg-muted">How well did you remember? (or swipe → / ←)</div>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ["again", "Again", "Forgot", "border-danger/40 text-danger"],
                ["hard", "Hard", "Struggled", "border-warning/40 text-warning"],
                ["good", "Good", "Recalled", "border-success/40 text-success"],
                ["easy", "Easy", "Instant", "border-brand/40 text-brand"],
              ] as const
            ).map(([r, label, sub, cls]) => (
              <button key={r} disabled={answer.pending} onClick={() => rate(r)} className={clsx("rounded-xl border bg-bg py-2 text-sm font-bold hover:bg-soft", cls)}>
                {label}
                <span className="block text-[10px] font-medium text-fg-muted">{sub}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <ErrorText error={answer.error} />
      {done && (
        <div className="mx-auto max-w-md">
          <ResultPanel result={answer.result} />
        </div>
      )}
    </div>
  );
}

export function ChallengeBody({ payload: p, answer, preview }: BodyProps<ChallengePayload>) {
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [revealModel, setRevealModel] = useState(false);
  const [localReveal, setLocalReveal] = useState(false);
  const [follow, setFollow] = useState<number | null>(null);
  const hasOptions = !!p.options && p.correctIndex !== undefined;
  const revealed = !!answer.result || localReveal;
  return (
    <QuestionShell label="Concept challenge">
      <RichText className="mb-4 text-[17px] font-semibold leading-snug">{p.prompt}</RichText>
      {hasOptions ? (
        <>
          <OptionList options={p.options!} selected={selected} correctIndex={revealed ? p.correctIndex! : null} revealed={revealed} onSelect={setSelected} />
          {!revealed && selected === null && <HintBox hints={p.hints} onReveal={answer.useHint} />}
          {!revealed && selected !== null && (
            <ConfidencePicker onPick={(c) => (preview ? setLocalReveal(true) : answer.submit({ selected, confidence: c }))} pending={answer.pending} />
          )}
        </>
      ) : (
        <>
          {!revealModel && (
            <>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="Explain your reasoning in a sentence or two…" className="input resize-none" />
              <HintBox hints={p.hints} onReveal={answer.useHint} />
              <button onClick={() => setRevealModel(true)} className="btn btn-primary mt-3 w-full">
                {draft.trim() ? "Compare with model answer" : "Show model answer"}
              </button>
            </>
          )}
          {revealModel && (
            <div className="animate-rise space-y-3">
              {draft.trim() && (
                <div className="rounded-xl border border-line-soft px-3 py-2 text-sm">
                  <div className="mb-1 text-xs font-bold text-fg-muted">Your answer</div>
                  {draft}
                </div>
              )}
              <div className="rounded-xl bg-success-soft px-3 py-2 text-sm">
                <div className="mb-1 text-xs font-bold text-success">Model answer</div>
                <RichText>{p.modelAnswer}</RichText>
              </div>
              {!revealed && !preview && (
                <div>
                  <div className="mb-2 text-xs font-semibold text-fg-muted">Did you get it?</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button disabled={answer.pending} onClick={() => answer.submit({ selfCorrect: true, confidence: draft.trim() ? "somewhat" : "unknown" })} className="btn border border-success/40 text-success">
                      Yes
                    </button>
                    <button disabled={answer.pending} onClick={() => answer.submit({ selfCorrect: false, confidence: "guessed" })} className="btn border border-warning/40 text-warning">
                      Partly
                    </button>
                    <button disabled={answer.pending} onClick={() => answer.submit({ selfCorrect: false, confidence: "unknown" })} className="btn border border-danger/40 text-danger">
                      No
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
      <ErrorText error={answer.error} />
      {(revealed || (revealModel && preview)) && (
        <ResultPanel
          result={answer.result}
          explanation={p.explanation}
          preview={preview}
          extra={
            p.followUp ? (
              <div className="rounded-xl border border-line-soft p-3">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-brand">Follow-up</div>
                <RichText className="mb-2 text-[15px] font-semibold">{p.followUp.question}</RichText>
                <OptionList options={p.followUp.options} selected={follow} correctIndex={follow !== null ? p.followUp.correctIndex : null} revealed={follow !== null} onSelect={setFollow} />
                {follow !== null && (
                  <div className="mt-2 text-sm text-fg-muted">
                    <RichText>{p.followUp.explanation}</RichText>
                  </div>
                )}
              </div>
            ) : null
          }
        />
      )}
    </QuestionShell>
  );
}
