"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { api } from "@/lib/client/api";
import { Sheet } from "@/components/ui/Sheet";

const COLORS = ["#7c3aed", "#2563eb", "#0891b2", "#059669", "#d97706", "#dc2626", "#db2777", "#4b5563"];
const EMOJIS = ["📘", "🧮", "🧪", "🧲", "🧬", "🌍", "💻", "📈", "✈️", "🏛️", "🎨", "⚖️"];

/** Creates a private course workspace (only you see it until you share posts from it). */
export function NewCourseButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [topics, setTopics] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ courseId: string }>("/api/courses", {
        name,
        code,
        emoji,
        color,
        topics: topics.split(/\n|,/).map((t) => t.trim()).filter(Boolean).slice(0, 30),
      });
      router.push(`/library/${r.courseId}`);
      router.refresh();
      setOpen(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
        <Plus className="h-4 w-4" /> New course
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="New course workspace">
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Course name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} placeholder="Organic Chemistry I" className="input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Code</span>
              <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} placeholder="CHEM 2423" className="input" />
            </label>
          </div>
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-fg-muted">Icon &amp; color</legend>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((e) => (
                <button type="button" key={e} onClick={() => setEmoji(e)} className={`h-9 w-9 rounded-lg text-lg ${emoji === e ? "bg-brand-soft ring-2 ring-brand" : "bg-muted"}`}>
                  {e}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              {COLORS.map((c) => (
                <button type="button" key={c} onClick={() => setColor(c)} aria-label={`Color ${c}`} className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-fg ring-offset-2 ring-offset-[var(--bg-elev)]" : ""}`} style={{ background: c }} />
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Topics (optional, one per line)</span>
            <textarea value={topics} onChange={(e) => setTopics(e.target.value)} rows={4} placeholder={"Alkanes\nStereochemistry\nSN1 vs SN2"} className="input resize-y" />
            <span className="mt-1 block text-xs text-fg-subtle">Topics are also created automatically from the documents you upload.</span>
          </label>
          {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create private course
          </button>
        </form>
      </Sheet>
    </>
  );
}
