"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, Loader2, Plus } from "lucide-react";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Logo } from "@/components/shell/Logo";

interface C {
  id: string;
  name: string;
  code: string;
  emoji: string;
  color: string;
  description: string;
  posts: number;
}

const GOALS = [
  { n: 10, label: "Casual", sub: "~5 min/day" },
  { n: 20, label: "Regular", sub: "~10 min/day" },
  { n: 35, label: "Serious", sub: "~20 min/day" },
  { n: 50, label: "Exam mode", sub: "~30 min/day" },
];

export function Onboarding({ name, courses, enrolled }: { name: string; courses: C[]; enrolled: string[] }) {
  const toast = useToast();
  const [picked, setPicked] = useState<Set<string>>(new Set(enrolled));
  const [goal, setGoal] = useState(20);
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = (id: string) => setPicked((p) => (p.has(id) ? new Set([...p].filter((x) => x !== id)) : new Set(p).add(id)));

  const finish = async () => {
    setBusy(true);
    try {
      for (const id of picked) if (!enrolled.includes(id)) await api(`/api/courses/${id}/enroll`, { on: true });
      if (own.trim()) await api("/api/courses", { name: own.trim() });
      await api("/api/me", { settings: { dailyGoal: goal } }, "PATCH");
      window.location.href = own.trim() && picked.size === 0 ? "/upload" : "/";
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Logo className="text-3xl" />
      <h1 className="mt-6 text-2xl font-extrabold">Welcome, {name}. What are you studying?</h1>
      <p className="mt-1 text-fg-muted">Pick courses to fill your feed. You can upload your own lecture slides and notes next.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {courses.map((c) => (
          <button
            key={c.id}
            onClick={() => toggle(c.id)}
            className={clsx("relative flex gap-3 rounded-2xl border-2 p-4 text-left transition", picked.has(c.id) ? "border-brand bg-brand-soft" : "border-line-soft hover:border-line")}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: `color-mix(in srgb, ${c.color} 20%, transparent)` }}>
              {c.emoji}
            </span>
            <span className="min-w-0">
              <span className="block font-bold">{c.name}</span>
              <span className="block text-xs text-fg-muted">
                {c.code} · {c.posts} posts
              </span>
              <span className="mt-1 line-clamp-2 block text-xs text-fg-muted">{c.description}</span>
            </span>
            {picked.has(c.id) && (
              <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                <Check className="h-4 w-4" />
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-line p-3">
        <Plus className="h-5 w-5 text-fg-muted" />
        <input value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or create your own course (e.g. Organic Chemistry)" className="flex-1 bg-transparent text-sm outline-none" />
      </div>

      <h2 className="mt-10 text-lg font-bold">Daily goal</h2>
      <p className="text-sm text-fg-muted">Questions answered per day. The feed suggests stopping when you hit it.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GOALS.map((g) => (
          <button key={g.n} onClick={() => setGoal(g.n)} className={clsx("rounded-2xl border-2 p-3 text-left", goal === g.n ? "border-brand bg-brand-soft" : "border-line-soft")}>
            <div className="text-xl font-extrabold">{g.n}</div>
            <div className="text-sm font-semibold">{g.label}</div>
            <div className="text-xs text-fg-muted">{g.sub}</div>
          </button>
        ))}
      </div>

      <button onClick={finish} disabled={busy || (picked.size === 0 && !own.trim())} className="btn btn-primary mt-10 w-full py-3 text-base">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : "Start studying"}
      </button>
    </main>
  );
}
