"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Loader2, RefreshCw } from "lucide-react";
import { api, tzOffset } from "@/lib/client/api";
import type { FeedEntry } from "@/lib/posts/view-types";
import { PostCard } from "@/components/post/PostCard";
import { Checkpoint } from "./Checkpoint";

export interface FeedCourse {
  id: string;
  name: string;
  code: string;
  emoji: string;
}

export type FeedMode = "mix" | "review" | "questions" | "learn";

interface FeedResponse {
  entries: FeedEntry[];
  exhausted: boolean;
  dueCount: number;
}

const SESSION_KEY = "synapse-session";

function loadSession(): { startedAt: number; acknowledged: string[] } {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      // A session ends after 30 idle minutes.
      if (Date.now() - (s.lastAt ?? 0) < 30 * 60_000) return { startedAt: s.startedAt, acknowledged: s.acknowledged ?? [] };
    }
  } catch {}
  return { startedAt: Date.now(), acknowledged: [] };
}

function saveSession(s: { startedAt: number; acknowledged: string[] }) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...s, lastAt: Date.now() }));
  } catch {}
}

export function Feed({
  courses,
  initialDue,
  showReasons,
  narration,
  lockedMode,
  header,
}: {
  courses: FeedCourse[];
  initialDue: number;
  showReasons: boolean;
  narration: boolean;
  lockedMode?: FeedMode;
  header?: React.ReactNode;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const mode = (lockedMode ?? (params.get("mode") as FeedMode | null) ?? "mix") as FeedMode;
  const courseId = params.get("course") ?? undefined;
  const topicId = params.get("topic") ?? undefined;
  const [entries, setEntries] = useState<FeedEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [due, setDue] = useState(initialDue);
  const [error, setError] = useState<string | null>(null);
  const shown = useRef<Set<string>>(new Set());
  const recent = useRef<{ topics: string[]; types: string[] }>({ topics: [], types: [] });
  const session = useRef<{ startedAt: number; acknowledged: string[] }>({ startedAt: Date.now(), acknowledged: [] });
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const filterKey = `${mode}|${courseId ?? ""}|${topicId ?? ""}`;

  const load = useCallback(
    async (reset = false) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      setError(null);
      try {
        if (reset) {
          shown.current = new Set();
          recent.current = { topics: [], types: [] };
        }
        const r = await api<FeedResponse>("/api/feed", {
          exclude: [...shown.current],
          limit: 8,
          filters: { mode, courseId, topicId },
          recentTopics: recent.current.topics,
          recentTypes: recent.current.types,
          session: { startedAt: session.current.startedAt, acknowledged: session.current.acknowledged },
          tzOffset: tzOffset(),
        });
        for (const e of r.entries) {
          if (e.kind === "post") {
            shown.current.add(e.post.id);
            if (e.post.topic) recent.current.topics = [...recent.current.topics, e.post.topic.id].slice(-6);
            recent.current.types = [...recent.current.types, e.post.type].slice(-6);
          }
        }
        setEntries((prev) => {
          const base = reset ? [] : prev;
          const seenCheckpoints = new Set(base.filter((e) => e.kind === "checkpoint").map((e) => (e as { id: string }).id));
          return [...base, ...r.entries.filter((e) => e.kind === "post" || !seenCheckpoints.has(e.id))];
        });
        setExhausted(r.exhausted || r.entries.filter((e) => e.kind === "post").length === 0);
        setDue(r.dueCount);
        saveSession(session.current);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [mode, courseId, topicId],
  );

  // (Re)load whenever filters change.
  useEffect(() => {
    session.current = loadSession();
    setEntries([]);
    setExhausted(false);
    load(true);
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  // Infinite scroll — but never past an unacknowledged checkpoint (healthy stopping points).
  const blocked = entries.some((e) => e.kind === "checkpoint"); // acknowledging removes the checkpoint
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !exhausted && !blocked) load();
    }, { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [load, exhausted, blocked, entries.length]);

  const setFilter = (next: { mode?: FeedMode; course?: string | null }) => {
    const sp = new URLSearchParams(params.toString());
    if (next.mode !== undefined) next.mode === "mix" ? sp.delete("mode") : sp.set("mode", next.mode);
    if (next.course !== undefined) {
      sp.delete("topic");
      next.course ? sp.set("course", next.course) : sp.delete("course");
    }
    const qs = sp.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };

  const acknowledge = (variant: string, then?: () => void) => {
    session.current = { ...session.current, acknowledged: [...new Set([...session.current.acknowledged, variant])] };
    if (variant === "break") session.current.startedAt = Date.now();
    saveSession(session.current);
    setEntries((prev) => prev.filter((e) => !(e.kind === "checkpoint" && e.variant === variant)));
    if (then) then();
    else setTimeout(() => load(), 0);
  };

  const modes: { m: FeedMode; label: string }[] = [
    { m: "mix", label: "For you" },
    { m: "review", label: due ? `Review · ${due}` : "Review" },
    { m: "questions", label: "Quiz me" },
    { m: "learn", label: "Learn new" },
  ];

  return (
    <div>
      {header}
      {!lockedMode && (
        <div className="no-scrollbar sticky top-12 z-30 -mx-0 flex gap-2 overflow-x-auto border-b border-line-soft bg-bg/95 px-3 py-2.5 backdrop-blur md:top-0 sm:mx-0 sm:px-0">
          {modes.map(({ m, label }) => (
            <button key={m} data-active={mode === m} onClick={() => setFilter({ mode: m })} className="chip">
              {label}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" />
          <button data-active={!courseId} onClick={() => setFilter({ course: null })} className="chip">
            All courses
          </button>
          {courses.map((c) => (
            <button key={c.id} data-active={courseId === c.id} onClick={() => setFilter({ course: courseId === c.id ? null : c.id })} className="chip">
              {c.emoji} {c.code || c.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 space-y-3 sm:mt-4 sm:space-y-6">
        {entries.map((e) =>
          e.kind === "post" ? (
            <PostCard key={e.post.id} post={e.post} reason={e.reason} showReason={showReasons} narration={narration} context={mode === "review" ? "review" : "feed"} onAnswered={(r) => r && setDue((d) => Math.max(0, d - (e.post.viewer.card?.isDue ? 1 : 0)))} />
          ) : (
            <Checkpoint
              key={e.id}
              variant={e.variant}
              data={e.data}
              onContinue={() => acknowledge(e.variant)}
              onSwitch={(m) => acknowledge(e.variant, () => setFilter({ mode: m }))}
            />
          ),
        )}
      </div>

      <div ref={sentinel} className="h-1" />
      {loading && (
        <div className="space-y-6 py-6">
          {entries.length === 0 ? (
            [0, 1].map((i) => (
              <div key={i} className="space-y-3 px-3">
                <div className="flex items-center gap-3">
                  <div className="skeleton h-9 w-9 rounded-full" />
                  <div className="skeleton h-3 w-40 rounded" />
                </div>
                <div className="skeleton aspect-square w-full rounded-lg" />
              </div>
            ))
          ) : (
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-fg-muted" />
          )}
        </div>
      )}
      {error && (
        <div className="py-8 text-center">
          <p className="text-sm text-danger">{error}</p>
          <button onClick={() => load()} className="btn btn-secondary btn-sm mt-2">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      )}
      {exhausted && !loading && !blocked && (
        <EndOfFeed mode={mode} hasPosts={entries.some((e) => e.kind === "post")} onSwitch={(m) => setFilter({ mode: m })} onRefresh={() => load(true)} />
      )}
    </div>
  );
}

function EndOfFeed({ mode, hasPosts, onSwitch, onRefresh }: { mode: FeedMode; hasPosts: boolean; onSwitch: (m: FeedMode) => void; onRefresh: () => void }) {
  return (
    <div className="mx-3 my-8 rounded-2xl border border-line-soft p-6 text-center sm:mx-0">
      <div className="brand-gradient mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full text-2xl text-white">✓</div>
      <h3 className="text-lg font-bold">{mode === "review" ? "No reviews due" : hasPosts ? "You're all caught up" : "Nothing here yet"}</h3>
      <p className="mx-auto mt-1 max-w-xs text-sm text-fg-muted">
        {mode === "review"
          ? "Everything you've studied is scheduled for later. Reviewing early doesn't help memory much."
          : hasPosts
            ? "You've seen everything worth showing right now. Come back later — reviews will be ready when they'll do the most good."
            : "Enroll in a course or upload your lecture notes to fill your feed."}
      </p>
      <div className={clsx("mt-4 flex flex-wrap justify-center gap-2")}>
        {mode !== "learn" && (
          <button onClick={() => onSwitch("learn")} className="btn btn-secondary btn-sm">
            Explore new topics
          </button>
        )}
        {mode !== "mix" && (
          <button onClick={() => onSwitch("mix")} className="btn btn-secondary btn-sm">
            Back to For you
          </button>
        )}
        <button onClick={onRefresh} className="btn btn-ghost btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>
    </div>
  );
}
