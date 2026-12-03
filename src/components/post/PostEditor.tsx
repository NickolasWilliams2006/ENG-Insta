"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import type { PostView } from "@/lib/posts/view-types";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const LABELS: Record<string, string> = {
  correctIndex: "Correct option # (0 = first)",
  optionExplanations: "Why each option is right/wrong",
  latex: "Equation (LaTeX)",
  expr: "Expression in x (mathjs)",
  xMin: "x min",
  xMax: "x max",
  yMin: "y min",
  yMax: "y max",
  realWorld: "Real-world connection",
  whenToUse: "When to use",
  commonMistakes: "Common mistakes",
  modelAnswer: "Model answer",
  followUp: "Follow-up question",
};

const label = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

/** Generic structured editor: walks the payload and renders fields for strings, numbers, booleans, lists, objects. */
function Field({ name, value, onChange, depth = 0 }: { name: string; value: Json; onChange: (v: Json) => void; depth?: number }) {
  if (typeof value === "string") {
    const long = value.length > 60 || ["explanation", "back", "body", "text", "why", "modelAnswer", "summary"].includes(name);
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">{label(name)}</span>
        {long ? (
          <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={Math.min(8, Math.max(2, Math.ceil(value.length / 60)))} className="input resize-y font-[inherit] text-sm" />
        ) : (
          <input value={value} onChange={(e) => onChange(e.target.value)} className="input text-sm" />
        )}
      </label>
    );
  }
  if (typeof value === "number") {
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">{label(name)}</span>
        <input type="number" step="any" value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} className="input text-sm" />
      </label>
    );
  }
  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
        {label(name)}
      </label>
    );
  }
  if (Array.isArray(value)) {
    const template: Json = value.length ? blank(value[0]) : "";
    return (
      <fieldset className="space-y-2 rounded-xl border border-line-soft p-3">
        <legend className="px-1 text-xs font-bold text-fg-muted">{label(name)}</legend>
        {value.map((item, i) => (
          <div key={i} className="flex gap-2">
            <div className="flex-1">
              <Field name={`${singular(name)} ${i + 1}`} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} depth={depth + 1} />
            </div>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="mt-5 self-start rounded-lg p-1.5 text-fg-muted hover:bg-muted hover:text-danger" aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...value, template])} className="btn btn-ghost btn-sm">
          <Plus className="h-4 w-4" /> Add
        </button>
      </fieldset>
    );
  }
  if (value && typeof value === "object") {
    return (
      <fieldset className={depth ? "space-y-2" : "space-y-3"}>
        {depth > 0 && <legend className="mb-1 text-xs font-bold text-fg-muted">{label(name)}</legend>}
        {Object.entries(value).map(([k, v]) =>
          k === "kind" ? null : <Field key={k} name={k} value={v} onChange={(nv) => onChange({ ...value, [k]: nv })} depth={depth + 1} />,
        )}
      </fieldset>
    );
  }
  return null;
}

function blank(v: Json): Json {
  if (typeof v === "string") return "";
  if (typeof v === "number") return 0;
  if (typeof v === "boolean") return false;
  if (Array.isArray(v)) return [];
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  return "";
}

const singular = (s: string) => (s.endsWith("s") ? s.slice(0, -1) : s);

export function PostEditor({ post, topics, onSaved, onCancel }: { post: PostView; topics: { id: string; name: string }[]; onSaved: (p: PostView) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(post.title);
  const [caption, setCaption] = useState(post.caption);
  const [difficulty, setDifficulty] = useState(post.difficulty);
  const [topicId, setTopicId] = useState(post.topic?.id ?? "");
  const [payload, setPayload] = useState<Json>(post.payload as Json);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const payloadChanged = JSON.stringify(payload) !== JSON.stringify(post.payload);
      const r = await api<{ post: PostView }>(
        `/api/posts/${post.id}`,
        { title, caption, difficulty, topicId: topicId || null, ...(payloadChanged ? { payload } : {}) },
        "PATCH",
      );
      onSaved(r.post);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="input text-sm" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Topic</span>
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)} className="input text-sm">
            <option value="">— none —</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Difficulty: {difficulty}/5</span>
          <input type="range" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
        </label>
      </div>
      <Field name="content" value={payload} onChange={setPayload} />
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-fg-muted">Caption</span>
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} className="input resize-y text-sm" />
      </label>
      <p className="text-xs text-fg-subtle">Math: use $…$ inline and $$…$$ for display. Editing the content marks it as reviewed by you.</p>
      {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="btn btn-ghost">
          Cancel
        </button>
        <button onClick={save} disabled={busy} className="btn btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </button>
      </div>
    </div>
  );
}
