"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Coffee, PartyPopper, CheckCircle2, Flame, Target } from "lucide-react";
import type { CheckpointVariant } from "@/lib/posts/view-types";
import type { FeedMode } from "./Feed";

/**
 * Healthy-session checkpoints: the feed pauses at natural stopping points
 * (goal met, long session, nothing valuable left) instead of scrolling forever.
 */
export function Checkpoint({ variant, data, onContinue, onSwitch }: { variant: CheckpointVariant; data: Record<string, unknown>; onContinue: () => void; onSwitch: (m: FeedMode) => void }) {
  if (variant === "goal") {
    const answered = Number(data.answered ?? 0);
    const correct = Number(data.correct ?? 0);
    const due = Number(data.dueCount ?? 0);
    return (
      <Card tone="brand">
        <PartyPopper className="mx-auto h-10 w-10" />
        <h3 className="mt-2 text-xl font-extrabold">Daily goal complete</h3>
        <p className="mt-1 text-sm text-white/85">
          {answered} answered · {answered ? Math.round((correct / answered) * 100) : 0}% correct
          {Number(data.streak) > 0 && (
            <>
              {" "}
              · <Flame className="inline h-4 w-4" /> {String(data.streak)}-day streak
            </>
          )}
        </p>
        <p className="mx-auto mt-3 max-w-xs text-sm text-white/85">
          {due > 0 ? `${due} review${due === 1 ? "" : "s"} still due — finishing them now locks in today's learning.` : "Stopping here is a great choice. Spacing beats cramming."}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/progress" className="btn bg-white text-black hover:bg-white/90">
            I&apos;m done for today
          </Link>
          {due > 0 ? (
            <button onClick={() => onSwitch("review")} className="btn bg-white/15 text-white hover:bg-white/25">
              Finish reviews
            </button>
          ) : (
            <button onClick={onContinue} className="btn bg-white/15 text-white hover:bg-white/25">
              Keep going
            </button>
          )}
        </div>
      </Card>
    );
  }
  if (variant === "break") return <BreakCard minutes={Number(data.minutes ?? 25)} breakMinutes={Number(data.breakMinutes ?? 5)} onContinue={onContinue} />;
  if (variant === "caught_up") {
    return (
      <Card>
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <h3 className="mt-2 text-lg font-bold">You&apos;re all caught up</h3>
        <p className="mx-auto mt-1 max-w-xs text-sm text-fg-muted">No reviews are due and you&apos;ve covered what&apos;s most useful right now. More scrolling won&apos;t help much.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button onClick={() => onSwitch("learn")} className="btn btn-primary btn-sm">
            Learn something new
          </button>
          <button onClick={() => onSwitch("questions")} className="btn btn-secondary btn-sm">
            <Target className="h-4 w-4" /> Quiz weak topics
          </button>
          <button onClick={onContinue} className="btn btn-ghost btn-sm">
            Keep scrolling
          </button>
        </div>
      </Card>
    );
  }
  return null;
}

function BreakCard({ minutes, breakMinutes, onContinue }: { minutes: number; breakMinutes: number; onContinue: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft((l) => (l ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const mm = left !== null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : null;
  return (
    <Card>
      <Coffee className="mx-auto h-10 w-10 text-warning" />
      <h3 className="mt-2 text-lg font-bold">{left === null ? `${minutes} minutes of focus — nice` : left > 0 ? "Break time" : "Welcome back"}</h3>
      {left === null && <p className="mx-auto mt-1 max-w-xs text-sm text-fg-muted">A short break helps consolidate what you just learned. Stand up, stretch, look away from the screen.</p>}
      {left !== null && left > 0 && <div className="mt-3 font-mono text-4xl font-bold tabular-nums">{mm}</div>}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {left === null && (
          <button onClick={() => setLeft(breakMinutes * 60)} className="btn btn-primary btn-sm">
            Start {breakMinutes}-min break
          </button>
        )}
        <button onClick={onContinue} className="btn btn-secondary btn-sm">
          {left !== null && left <= 0 ? "Resume studying" : left !== null ? "End break early" : "Keep going"}
        </button>
      </div>
    </Card>
  );
}

function Card({ children, tone }: { children: React.ReactNode; tone?: "brand" }) {
  return (
    <div className={`animate-rise mx-3 rounded-2xl p-6 text-center sm:mx-0 ${tone === "brand" ? "brand-gradient text-white" : "border border-line-soft bg-elev"}`}>{children}</div>
  );
}
