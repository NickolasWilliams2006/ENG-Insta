"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, CheckCheck, HelpCircle, Layers, Loader2, Plus, Trash2, Calculator } from "lucide-react";
import { api } from "@/lib/client/api";
import { PostCard } from "@/components/post/PostCard";
import type { PostView } from "@/lib/posts/view-types";
import type { CourseWithTopics } from "@/lib/services/study";

type Kind = "flashcard" | "mcq" | "truefalse" | "concept" | "numeric";

const KINDS: { k: Kind; label: string; icon: React.ElementType; hint: string }[] = [
  { k: "flashcard", label: "Flashcard", icon: Layers, hint: "Front and back — recall before flipping" },
  { k: "mcq", label: "Multiple choice", icon: HelpCircle, hint: "One correct option, with an explanation" },
  { k: "truefalse", label: "True / false", icon: CheckCheck, hint: "A statement to swipe on" },
  { k: "concept", label: "Concept card", icon: BookOpen, hint: "A headline and up to 5 key points" },
  { k: "numeric", label: "Problem", icon: Calculator, hint: "Numeric answer with worked steps" },
];

/**
 * Hand-written posts. Content is entirely the author's; nothing here is AI-generated.
 * Math: $…$ inline, $$…$$ display. The preview is the real post card in preview mode.
 */
export function Composer({ courses, groups, defaultVisibility, me }: {
  courses: CourseWithTopics[];
  groups: { id: string; name: string; emoji: string }[];
  defaultVisibility: "private" | "followers" | "public";
  me: { id: string; username: string; displayName: string; avatarHue: number; isOfficial: boolean };
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("flashcard");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [difficulty, setDifficulty] = useState(3);
  const [visibility, setVisibility] = useState<"private" | "followers" | "group" | "public">(defaultVisibility);
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "");
  // per-type fields
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [statement, setStatement] = useState("");
  const [tf, setTf] = useState(true);
  const [headline, setHeadline] = useState("");
  const [points, setPoints] = useState(["", ""]);
  const [answer, setAnswer] = useState("");
  const [units, setUnits] = useState("");
  const [steps, setSteps] = useState([""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const course = courses.find((c) => c.id === courseId);

  const payload = useMemo((): Record<string, unknown> => {
    switch (kind) {
      case "flashcard":
        return { front, back };
      case "mcq":
        return { question, options: options.filter((o) => o.trim()), correctIndex: correct, explanation };
      case "truefalse":
        return { statement, answer: tf, explanation };
      case "concept":
        return { headline, points: points.filter((p) => p.trim()), explanation };
      case "numeric":
        return { question, answer: Number(answer), ...(units ? { units } : {}), steps: steps.filter((s) => s.trim()) };
    }
  }, [kind, front, back, question, options, correct, explanation, statement, tf, headline, points, answer, units, steps]);

  const autoTitle = title.trim() || (kind === "flashcard" ? front : kind === "truefalse" ? statement : kind === "concept" ? headline : question).replace(/\$/g, "").slice(0, 80);

  const preview: PostView | null = course
    ? {
        id: "preview",
        type: kind,
        title: autoTitle || "Untitled",
        caption,
        payload,
        difficulty,
        tags: [],
        status: "draft",
        visibility: visibility,
        origin: "user",
        createdAt: Date.now(),
        author: me,
        course: { id: course.id, name: course.name, code: course.code, color: course.color, emoji: course.emoji, subject: "" },
        topic: course.topics.find((t) => t.id === topicId) ? { id: topicId, name: course.topics.find((t) => t.id === topicId)!.name, slug: "" } : null,
        source: null,
        uncertaintyNote: null,
        counts: { likes: 0, comments: 0, saves: 0, shares: 0 },
        viewer: { liked: false, saved: false, isOwner: true, card: null, lastAttempt: null },
      }
    : null;

  const valid =
    !!courseId &&
    (kind === "flashcard"
      ? front.trim() && back.trim()
      : kind === "mcq"
        ? question.trim() && options.filter((o) => o.trim()).length >= 2 && options[correct]?.trim() && explanation.trim()
        : kind === "truefalse"
          ? statement.trim() && explanation.trim()
          : kind === "concept"
            ? headline.trim() && points.some((p) => p.trim()) && explanation.trim()
            : question.trim() && answer.trim() !== "" && Number.isFinite(Number(answer)) && steps.some((s) => s.trim()));

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ post: PostView }>("/api/posts", {
        courseId,
        topicId: topicId || null,
        type: kind,
        title: autoTitle || "Untitled",
        caption,
        payload,
        difficulty,
        visibility,
        groupId: visibility === "group" ? groupId : null,
      });
      router.push(`/post/${r.post.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const list = (items: string[], setItems: (v: string[]) => void, placeholder: string, max: number, extra?: (i: number) => React.ReactNode) => (
    <div className="space-y-2">
      {items.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          {extra?.(i)}
          <input value={v} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`${placeholder} ${i + 1}`} className="input" />
          {items.length > 1 && (
            <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-fg-muted hover:text-danger" aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ))}
      {items.length < max && (
        <button type="button" onClick={() => setItems([...items, ""])} className="btn btn-ghost btn-sm">
          <Plus className="h-4 w-4" /> Add
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_470px]">
      <div className="space-y-5">
        <div className="flex gap-2">
          <Link href="/upload" className="chip">
            From a lecture or notes
          </Link>
          <span data-active className="chip">
            Write a post by hand
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {KINDS.map((k) => (
            <button key={k.k} onClick={() => setKind(k.k)} title={k.hint} className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-semibold ${kind === k.k ? "border-brand bg-brand-soft text-brand" : "border-line-soft hover:bg-soft"}`}>
              <k.icon className="h-5 w-5" /> {k.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Course</span>
            <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setTopicId(""); }} className="input">
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Topic</span>
            <select value={topicId} onChange={(e) => setTopicId(e.target.value)} className="input">
              <option value="">— none —</option>
              {course?.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {kind === "flashcard" && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Front (question or prompt)</span>
              <textarea value={front} onChange={(e) => setFront(e.target.value)} rows={2} className="input resize-y" placeholder="What does Lenz's law say about the direction of induced current?" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Back (answer)</span>
              <textarea value={back} onChange={(e) => setBack(e.target.value)} rows={3} className="input resize-y" />
            </label>
          </>
        )}
        {(kind === "mcq" || kind === "numeric") && (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Question</span>
            <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} className="input resize-y" />
          </label>
        )}
        {kind === "mcq" && (
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Options — select the correct one</legend>
            {list(options, setOptions, "Option", 6, (i) => (
              <input type="radio" name="correct" checked={correct === i} onChange={() => setCorrect(i)} className="accent-[var(--brand)]" aria-label={`Option ${i + 1} is correct`} />
            ))}
          </fieldset>
        )}
        {kind === "truefalse" && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Statement</span>
              <textarea value={statement} onChange={(e) => setStatement(e.target.value)} rows={2} className="input resize-y" />
            </label>
            <div className="flex gap-2">
              {[true, false].map((b) => (
                <button key={String(b)} type="button" onClick={() => setTf(b)} data-active={tf === b} className="chip">
                  The statement is {b ? "true" : "false"}
                </button>
              ))}
            </div>
          </>
        )}
        {kind === "concept" && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Headline (the one-line takeaway)</span>
              <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="input" />
            </label>
            <fieldset>
              <legend className="mb-1 text-xs font-semibold text-fg-muted">Key points (up to 5)</legend>
              {list(points, setPoints, "Point", 5)}
            </fieldset>
          </>
        )}
        {kind === "numeric" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-fg-muted">Answer (number)</span>
                <input value={answer} onChange={(e) => setAnswer(e.target.value)} inputMode="decimal" className="input" placeholder="0.050" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-fg-muted">Units</span>
                <input value={units} onChange={(e) => setUnits(e.target.value)} className="input" placeholder="Wb" />
              </label>
            </div>
            <fieldset>
              <legend className="mb-1 text-xs font-semibold text-fg-muted">Worked solution steps</legend>
              {list(steps, setSteps, "Step", 10)}
            </fieldset>
          </>
        )}
        {(kind === "mcq" || kind === "truefalse" || kind === "concept") && (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">{kind === "concept" ? "Explanation" : "Why is this the answer?"}</span>
            <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} className="input resize-y" />
          </label>
        )}

        <details className="rounded-xl border border-line-soft p-3">
          <summary className="cursor-pointer text-sm font-semibold">Title, caption &amp; difficulty</summary>
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Title (optional)</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={autoTitle} className="input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Caption</span>
              <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} maxLength={2000} className="input resize-y" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Difficulty: {difficulty}/5</span>
              <input type="range" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
            </label>
          </div>
        </details>

        <fieldset>
          <legend className="mb-1 text-xs font-semibold text-fg-muted">Who can see it</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["private", "Only me"],
                ["group", "Study group"],
                ["followers", "Followers"],
                ["public", "Public"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} type="button" disabled={v === "group" && !groups.length} onClick={() => setVisibility(v)} data-active={visibility === v} className="chip disabled:opacity-40">
                {l}
              </button>
            ))}
          </div>
          {visibility === "group" && groups.length > 0 && (
            <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="input mt-2 max-w-xs">
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.emoji} {g.name}
                </option>
              ))}
            </select>
          )}
        </fieldset>
        <p className="text-xs text-fg-subtle">Math: use $…$ inline and $$…$$ for display.</p>
        {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <button onClick={publish} disabled={!valid || busy} className="btn btn-primary w-full sm:w-auto">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Publish
        </button>
      </div>

      <div className="lg:sticky lg:top-8 lg:self-start">
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-subtle">Preview</div>
        {preview && valid ? (
          <PostCard key={JSON.stringify(payload) + kind} post={preview} preview tracking={false} />
        ) : (
          <div className="card flex aspect-[4/5] items-center justify-center p-8 text-center text-sm text-fg-muted">Fill in the fields to see your post.</div>
        )}
      </div>
    </div>
  );
}
