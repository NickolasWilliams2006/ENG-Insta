"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowLeft, Check, Clock, FileText, Loader2, X } from "lucide-react";
import { api, tzOffset } from "@/lib/client/api";
import { RichText } from "@/components/ui/RichText";
import { Ring } from "@/components/ui/Ring";
import { useToast } from "@/components/ui/Toast";
import { OriginChip } from "./MasteryChip";
import type { PracticeItem, PracticeResult } from "@/lib/db/schema";

interface Practice {
  id: string;
  title: string;
  examId: string | null;
  courseId: string;
  engine: string;
  status: "generating" | "ready" | "submitted" | "failed";
  items: PracticeItem[];
  timeLimitMin: number;
  startedAt: number | null;
  submittedAt: number | null;
  score: number | null;
  results: (PracticeResult & { needsSelfGrade?: boolean })[] | null;
  error: string | null;
}

type Response = { selected?: number; boolean?: boolean; text?: string };
type P = Record<string, unknown>;

const SECTION_LABEL: Record<PracticeItem["section"], string> = {
  multiple_choice: "Part A · Multiple choice",
  short_answer: "Part B · Short answer",
  calculation: "Part C · Calculations",
  conceptual: "Part D · Conceptual",
};

const storeKey = (id: string) => `synapse-practice-${id}`;
function loadDraft(id: string): Record<string, Response> {
  try {
    return JSON.parse(localStorage.getItem(storeKey(id)) ?? "{}");
  } catch {
    return {};
  }
}
function saveDraft(id: string, r: Record<string, Response>) {
  try {
    localStorage.setItem(storeKey(id), JSON.stringify(r));
  } catch {}
}

const answered = (r?: Response) => !!r && (r.selected !== undefined || r.boolean !== undefined || !!r.text?.trim());

function formatClock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
}

function Source({ item }: { item: PracticeItem }) {
  if (!item.sourceLocator && !item.sourceDocumentTitle) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-fg-subtle">
      <FileText className="h-3 w-3" />
      {[item.sourceDocumentTitle, item.sourceLocator].filter(Boolean).join(" · ")}
    </span>
  );
}

function questionText(item: PracticeItem): string {
  const p = item.payload as P;
  return String(p.question ?? p.statement ?? p.text ?? "");
}

export function PracticeRunner({ id }: { id: string }) {
  const toast = useToast();
  const [pe, setPe] = useState<Practice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const autoSubmitted = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ practice: Practice }>(`/api/practice/${id}`);
      setPe(r.practice);
      return r.practice;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [id]);

  useEffect(() => {
    setResponses(loadDraft(id));
    load();
  }, [id, load]);

  // A practice exam is normally ready on arrival; poll briefly if it's still being assembled.
  useEffect(() => {
    if (pe?.status !== "generating") return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [pe?.status, load]);

  useEffect(() => {
    if (pe?.status !== "ready") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [pe?.status]);

  const setResponse = (itemId: string, r: Response) => {
    setResponses((prev) => {
      const next = { ...prev, [itemId]: r };
      saveDraft(id, next);
      return next;
    });
  };

  const submit = useCallback(
    async (auto = false) => {
      if (!pe) return;
      const missing = pe.items.filter((i) => !answered(responses[i.id])).length;
      if (!auto && missing && !confirm(`${missing} question${missing === 1 ? " is" : "s are"} unanswered. Submit anyway?`)) return;
      setSubmitting(true);
      try {
        await api(`/api/practice/${id}/submit`, { responses, tzOffset: tzOffset() });
        try {
          localStorage.removeItem(storeKey(id));
        } catch {}
        if (auto) toast("Time's up — your exam was submitted.", "info");
        await load();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        toast((e as Error).message, "error");
      } finally {
        setSubmitting(false);
      }
    },
    [pe, responses, id, load, toast],
  );

  const deadline = pe?.startedAt ? pe.startedAt + pe.timeLimitMin * 60_000 : null;
  const remaining = deadline ? deadline - now : null;
  useEffect(() => {
    if (pe?.status === "ready" && remaining !== null && remaining <= 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit(true);
    }
  }, [remaining, pe?.status, submit]);

  const sections = useMemo(() => {
    const out: { section: PracticeItem["section"]; items: { item: PracticeItem; n: number }[] }[] = [];
    (pe?.items ?? []).forEach((item, i) => {
      let s = out.find((x) => x.section === item.section);
      if (!s) out.push((s = { section: item.section, items: [] }));
      s.items.push({ item, n: i + 1 });
    });
    return out;
  }, [pe?.items]);

  if (error) return <p className="p-8 text-center text-danger">{error}</p>;
  if (!pe || pe.status === "generating")
    return (
      <div className="flex flex-col items-center gap-3 p-16 text-fg-muted">
        <Loader2 className="h-6 w-6 animate-spin" /> Assembling your practice exam…
      </div>
    );
  if (pe.status === "failed")
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-warning" />
        <h1 className="mt-2 text-lg font-bold">Couldn&apos;t build this exam</h1>
        <p className="mt-1 text-sm text-fg-muted">{pe.error}</p>
        <Link href="/study" className="btn btn-secondary btn-sm mt-4">
          Back to Study
        </Link>
      </div>
    );

  const totalPoints = pe.items.reduce((a, i) => a + i.points, 0);
  const origins = [...new Set(pe.items.map((i) => i.origin))];
  const back = pe.examId ? `/exams/${pe.examId}` : "/study";

  if (pe.status === "submitted" && pe.results) return <Results pe={pe} sections={sections} back={back} totalPoints={totalPoints} onRegraded={load} />;

  const done = pe.items.filter((i) => answered(responses[i.id])).length;
  const low = remaining !== null && remaining < 5 * 60_000;

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-24">
      <div className="sticky top-12 z-30 -mx-4 flex items-center gap-3 border-b border-line-soft bg-bg/95 px-4 py-3 backdrop-blur md:top-0">
        <Link href={back} className="rounded-full p-1 hover:bg-muted" aria-label="Leave exam (your answers are saved on this device)">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{pe.title}</div>
          <div className="text-xs text-fg-muted">
            {done}/{pe.items.length} answered · {totalPoints} points
          </div>
        </div>
        {remaining !== null && (
          <span className={clsx("flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold tabular-nums", low ? "bg-danger-soft text-danger" : "bg-muted")}>
            <Clock className="h-4 w-4" /> {formatClock(remaining)}
          </span>
        )}
        <button onClick={() => submit(false)} disabled={submitting} className="btn btn-primary btn-sm">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        Sources in this exam: {origins.map((o) => <OriginChip key={o} origin={o} />)}
      </div>
      {pe.error && <p className="mt-3 rounded-xl bg-warning-soft px-4 py-2 text-sm text-warning">{pe.error}</p>}

      {sections.map((s) => (
        <section key={s.section} className="mt-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-fg-muted">{SECTION_LABEL[s.section]}</h2>
          <div className="space-y-4">
            {s.items.map(({ item, n }) => (
              <article key={item.id} id={`q-${n}`} className="card p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">Q{n}</span>
                  <span className="text-xs text-fg-muted">{item.points} pt{item.points === 1 ? "" : "s"}</span>
                  <OriginChip origin={item.origin} />
                  <Source item={item} />
                </div>
                <div className="prose-post text-[15px]">
                  <RichText>{questionText(item)}</RichText>
                </div>
                <div className="mt-3">
                  <ItemInput item={item} value={responses[item.id]} onChange={(r) => setResponse(item.id, r)} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <div className="mt-8 flex justify-end">
        <button onClick={() => submit(false)} disabled={submitting} className="btn btn-primary">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit exam
        </button>
      </div>
    </div>
  );
}

function ItemInput({ item, value, onChange }: { item: PracticeItem; value?: Response; onChange: (r: Response) => void }) {
  const p = item.payload as P;
  switch (item.type) {
    case "mcq":
      return (
        <div className="space-y-2">
          {(p.options as string[]).map((o, i) => (
            <button
              key={i}
              onClick={() => onChange({ selected: i })}
              className={clsx(
                "flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition",
                value?.selected === i ? "border-brand bg-brand-soft" : "border-line-soft hover:bg-soft",
              )}
            >
              <span className={clsx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold", value?.selected === i ? "border-brand bg-brand text-white" : "border-line")}>
                {String.fromCharCode(65 + i)}
              </span>
              <RichText inline>{o}</RichText>
            </button>
          ))}
        </div>
      );
    case "truefalse":
      return (
        <div className="flex gap-2">
          {[true, false].map((b) => (
            <button key={String(b)} onClick={() => onChange({ boolean: b })} className={clsx("btn flex-1", value?.boolean === b ? "btn-primary" : "btn-secondary")}>
              {b ? "True" : "False"}
            </button>
          ))}
        </div>
      );
    case "numeric":
      return (
        <label className="flex items-center gap-2">
          <input value={value?.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} inputMode="decimal" placeholder="Your answer" className="input max-w-[220px]" />
          {typeof p.units === "string" && p.units && <span className="text-sm text-fg-muted">{p.units}</span>}
        </label>
      );
    case "fillblank":
      return <input value={value?.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} placeholder="Missing word or phrase" className="input" />;
    case "short":
      return <textarea value={value?.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} rows={4} placeholder="Explain in your own words" className="input resize-y" />;
  }
}

function correctAnswer(item: PracticeItem): React.ReactNode {
  const p = item.payload as P;
  switch (item.type) {
    case "mcq":
      return <RichText inline>{`${String.fromCharCode(65 + Number(p.correctIndex))}. ${(p.options as string[])[Number(p.correctIndex)]}`}</RichText>;
    case "truefalse":
      return p.answer ? "True" : "False";
    case "fillblank":
      return <RichText inline>{(p.answers as string[]).join(" / ")}</RichText>;
    case "numeric":
      return `${p.answer}${p.units ? ` ${p.units}` : ""}`;
    case "short":
      return <RichText>{String(p.modelAnswer ?? "")}</RichText>;
  }
}

function yourAnswer(item: PracticeItem, r: Response | undefined): React.ReactNode {
  if (!answered(r)) return <span className="text-fg-subtle">— no answer —</span>;
  const p = item.payload as P;
  if (item.type === "mcq") return <RichText inline>{`${String.fromCharCode(65 + (r!.selected ?? 0))}. ${(p.options as string[])[r!.selected ?? 0] ?? ""}`}</RichText>;
  if (item.type === "truefalse") return r!.boolean ? "True" : "False";
  return `${r!.text ?? ""}${item.type === "numeric" && p.units ? ` ${p.units}` : ""}`;
}

function Results({
  pe,
  sections,
  back,
  totalPoints,
  onRegraded,
}: {
  pe: Practice;
  sections: { section: PracticeItem["section"]; items: { item: PracticeItem; n: number }[] }[];
  back: string;
  totalPoints: number;
  onRegraded: () => Promise<unknown>;
}) {
  const toast = useToast();
  const results = new Map((pe.results ?? []).map((r) => [r.itemId, r]));
  const pending = (pe.results ?? []).filter((r) => r.needsSelfGrade);
  const [grades, setGrades] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const earned = pe.items.reduce((a, i) => a + i.points * (results.get(i.id)?.score ?? 0), 0);
  const minutes = pe.startedAt && pe.submittedAt ? Math.max(1, Math.round((pe.submittedAt - pe.startedAt) / 60000)) : null;

  const saveGrades = async () => {
    setSaving(true);
    try {
      await api(`/api/practice/${pe.id}/submit`, { selfGrades: grades, tzOffset: tzOffset() });
      await onRegraded();
      setGrades({});
      toast("Self-grades saved", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-24 pt-4 sm:pt-8">
      <Link href={back} className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <header className="mt-3 flex flex-wrap items-center gap-5">
        <Ring value={pe.score ?? 0} size={96} stroke={8} tone="auto" label={`${Math.round((pe.score ?? 0) * 100)}%`} sub={`${Math.round(earned * 10) / 10}/${totalPoints} pts`} />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold tracking-tight">{pe.title}</h1>
          <p className="text-sm text-fg-muted">
            {pe.items.length} questions{minutes ? ` · finished in ${minutes} min of ${pe.timeLimitMin}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {sections.map((s) => {
              const pts = s.items.reduce((a, { item }) => a + item.points, 0);
              const got = s.items.reduce((a, { item }) => a + item.points * (results.get(item.id)?.score ?? 0), 0);
              return (
                <span key={s.section} className="rounded-full bg-muted px-2 py-1">
                  {SECTION_LABEL[s.section].split(" · ")[1]}: <b>{Math.round((got / Math.max(1, pts)) * 100)}%</b>
                </span>
              );
            })}
          </div>
        </div>
      </header>
      <p className="mt-4 text-xs text-fg-muted">Questions from your question bank also updated your spaced-repetition schedule, so misses will come back for review.</p>

      {pending.length > 0 && (
        <div className="mt-6 rounded-xl border border-warning bg-warning-soft p-4 text-sm">
          <b>{pending.length} written answer{pending.length === 1 ? "" : "s"} need your grade.</b> Compare with the model answer below and mark each one — your score updates when you save.
          <div className="mt-3">
            <button onClick={saveGrades} disabled={saving || Object.keys(grades).length === 0} className="btn btn-primary btn-sm">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save self-grades ({Object.keys(grades).length}/{pending.length})
            </button>
          </div>
        </div>
      )}

      {sections.map((s) => (
        <section key={s.section} className="mt-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-fg-muted">{SECTION_LABEL[s.section]}</h2>
          <div className="space-y-4">
            {s.items.map(({ item, n }) => {
              const r = results.get(item.id);
              const p = item.payload as P;
              const partial = r && r.score > 0 && r.score < 1;
              return (
                <article key={item.id} className={clsx("card border-l-4 p-4", r?.needsSelfGrade ? "border-l-warning" : r?.correct ? "border-l-success" : partial ? "border-l-warning" : "border-l-danger")}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">Q{n}</span>
                    {r?.needsSelfGrade ? (
                      <span className="text-xs font-semibold text-warning">Needs your grade</span>
                    ) : r?.correct ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-success">
                        <Check className="h-3.5 w-3.5" /> Correct
                      </span>
                    ) : (
                      <span className={clsx("flex items-center gap-1 text-xs font-semibold", partial ? "text-warning" : "text-danger")}>
                        <X className="h-3.5 w-3.5" /> {partial ? `Partial (${Math.round((r?.score ?? 0) * 100)}%)` : "Incorrect"}
                      </span>
                    )}
                    <span className="text-xs text-fg-muted">
                      {Math.round(item.points * (r?.score ?? 0) * 10) / 10}/{item.points} pts
                    </span>
                    <OriginChip origin={item.origin} />
                    <Source item={item} />
                  </div>
                  <div className="prose-post text-[15px]">
                    <RichText>{questionText(item)}</RichText>
                  </div>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-fg-muted">Your answer</dt>
                      <dd className="whitespace-pre-wrap">{yourAnswer(item, r?.response as Response | undefined)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-fg-muted">{item.type === "short" ? "Model answer" : "Correct answer"}</dt>
                      <dd>{correctAnswer(item)}</dd>
                    </div>
                    {Array.isArray(p.rubric) && p.rubric.length > 0 && (
                      <div>
                        <dt className="text-xs font-semibold text-fg-muted">Rubric</dt>
                        <dd>
                          <ul className="list-disc pl-5">
                            {(p.rubric as string[]).map((x, i) => (
                              <li key={i}>{x}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    )}
                    {r?.feedback && <p className="rounded-lg bg-soft px-3 py-2 text-fg-muted">{r.feedback}</p>}
                    {typeof p.explanation === "string" && p.explanation && (
                      <div className="rounded-lg bg-soft px-3 py-2">
                        <RichText>{p.explanation}</RichText>
                      </div>
                    )}
                    {Array.isArray(p.steps) && (
                      <details>
                        <summary className="cursor-pointer text-xs font-semibold text-link">Step-by-step solution</summary>
                        <ol className="mt-2 list-decimal space-y-1 pl-5">
                          {(p.steps as string[]).map((st, i) => (
                            <li key={i}>
                              <RichText inline>{st}</RichText>
                            </li>
                          ))}
                        </ol>
                      </details>
                    )}
                  </dl>
                  {r?.needsSelfGrade && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        { v: 1, label: "Got it" },
                        { v: 0.5, label: "Partly" },
                        { v: 0, label: "Missed it" },
                      ].map((g) => (
                        <button key={g.v} data-active={grades[item.id] === g.v} onClick={() => setGrades({ ...grades, [item.id]: g.v })} className="chip">
                          {g.label}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
