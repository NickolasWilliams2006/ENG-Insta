"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { UploadCloud, FileText, Loader2, Sparkles, Cpu, CheckCircle2, AlertCircle, ChevronRight, Lock } from "lucide-react";
import { api } from "@/lib/client/api";
import { DOC_KINDS, DOC_KIND_LABELS } from "@/lib/posts/schema";
import { timeAgo } from "@/lib/format";

interface Doc {
  id: string;
  title: string;
  filename: string;
  status: string;
  error: string | null;
  sectionCount: number;
  createdAt: number;
  courseId: string;
  job: { id: string; status: string; itemCount: number } | null;
}

interface Extracted {
  id: string;
  title: string;
  status: string;
  error: string | null;
  sectionCount: number;
  extractionNote: string | null;
}

const ACCEPT = ".pdf,.pptx,.docx,.txt,.md,.png,.jpg,.jpeg,.webp";

export function UploadFlow({ ai, courses, documents, defaultCourse }: { ai: { available: boolean; model: string }; courses: { id: string; name: string; emoji: string; mine: boolean }[]; documents: Doc[]; defaultCourse?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [courseId, setCourseId] = useState(defaultCourse ?? courses[0]?.id ?? "");
  const [kind, setKind] = useState<string>("lecture");
  const [title, setTitle] = useState("");
  const [instructor, setInstructor] = useState(false);
  const [busy, setBusy] = useState<"upload" | "generate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<Extracted | null>(null);
  const [sections, setSections] = useState<{ locator: string; heading: string; text: string }[]>([]);
  const [engine, setEngine] = useState<"auto" | "offline">(ai.available ? "auto" : "offline");
  const [focus, setFocus] = useState("");
  const [maxItems, setMaxItems] = useState(40);

  const pick = (f: File | null) => {
    setError(null);
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  };

  const upload = async () => {
    if (!file || !courseId) return;
    setBusy("upload");
    setError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("courseId", courseId);
      fd.set("kind", kind);
      fd.set("title", title);
      fd.set("instructorProvided", String(instructor));
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      let d: Extracted = data.document;
      // Images are transcribed in the background — poll until extraction finishes.
      while (d.status === "uploaded" || d.status === "extracting") {
        await new Promise((r) => setTimeout(r, 1500));
        d = (await api<{ document: Extracted }>(`/api/documents/${d.id}`)).document;
      }
      setDoc(d);
      if (d.status === "extracted") {
        const full = await api<{ sections: { locator: string; heading: string; text: string }[] }>(`/api/documents/${d.id}`);
        setSections(full.sections);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const generate = async (documentId: string) => {
    setBusy("generate");
    setError(null);
    try {
      const r = await api<{ jobId: string }>(`/api/documents/${documentId}/generate`, { engine, focus: focus || undefined, maxItems });
      router.push(`/drafts/${r.jobId}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Turn your material into posts</h1>
        <p className="mt-1 text-sm text-fg-muted">Upload lecture slides, notes, a textbook excerpt, homework or a practice exam. You review every post before anything is published.</p>
      </div>

      {!doc && (
        <div className="space-y-4">
          <button
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pick(e.dataTransfer.files[0] ?? null);
            }}
            className={clsx("flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-12 text-center transition", drag ? "border-brand bg-brand-soft" : "border-line hover:border-fg-subtle")}
          >
            {file ? <FileText className="h-12 w-12 text-brand" /> : <UploadCloud className="h-12 w-12 text-fg-muted" />}
            <div className="text-lg font-bold">{file ? file.name : "Drag a file here or click to choose"}</div>
            <div className="text-sm text-fg-muted">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "PDF · PPTX · DOCX · TXT · Markdown · photos of handwritten notes (PNG/JPG) — up to 25 MB"}</div>
          </button>
          <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Course</span>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input">
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">What is it?</span>
              <select value={kind} onChange={(e) => setKind(e.target.value)} className="input">
                {DOC_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {DOC_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Title</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lecture 8 — Electromagnetic Waves" className="input" />
            </label>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={instructor} onChange={(e) => setInstructor(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--brand)]" />
            <span>
              Provided by my instructor <span className="text-fg-muted">(posts are labeled “Instructor material” and can only be shared privately or with a study group)</span>
            </span>
          </label>
          <p className="flex items-center gap-1.5 text-xs text-fg-muted">
            <Lock className="h-3.5 w-3.5" /> Files stay private to you. Only posts you approve are ever shared.
          </p>
          {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <button onClick={upload} disabled={!file || !courseId || busy !== null} className="btn btn-primary w-full py-3">
            {busy === "upload" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Reading your file…
              </>
            ) : (
              "Upload & read"
            )}
          </button>
        </div>
      )}

      {doc && (
        <div className="space-y-5">
          {doc.status === "failed" ? (
            <div className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="h-5 w-5" /> We couldn&apos;t read “{doc.title}”
              </div>
              <p className="mt-1">{doc.error}</p>
              <button onClick={() => setDoc(null)} className="btn btn-secondary btn-sm mt-3">
                Try another file
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-line-soft p-4">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-5 w-5 text-success" /> Read {doc.sectionCount} section{doc.sectionCount === 1 ? "" : "s"} from “{doc.title}”
                </div>
                {doc.extractionNote && <p className="mt-1 text-sm text-warning">{doc.extractionNote}</p>}
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                  {sections.slice(0, 30).map((s, i) => (
                    <div key={i} className="w-44 shrink-0 rounded-xl bg-soft p-2.5 text-xs">
                      <div className="font-bold text-brand">{s.locator}</div>
                      <div className="truncate font-semibold">{s.heading || "—"}</div>
                      <div className="mt-1 line-clamp-3 text-fg-muted">{s.text}</div>
                    </div>
                  ))}
                </div>
                <Link href={`/documents/${doc.id}`} className="mt-2 inline-flex items-center text-xs font-semibold text-link">
                  View extracted text <ChevronRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="space-y-4 rounded-2xl border border-line-soft p-4">
                <h2 className="font-bold">Generate posts</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    disabled={!ai.available}
                    onClick={() => setEngine("auto")}
                    className={clsx("rounded-xl border-2 p-3 text-left", engine === "auto" ? "border-brand bg-brand-soft" : "border-line-soft", !ai.available && "opacity-50")}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <Sparkles className="h-4 w-4 text-brand" /> AI (Claude)
                    </div>
                    <div className="mt-1 text-xs text-fg-muted">
                      {ai.available ? "Concept cards, reels, worked problems, MCQs with distractors — each grounded in a quoted source passage." : "Not configured: set ANTHROPIC_API_KEY on the server to enable."}
                    </div>
                  </button>
                  <button onClick={() => setEngine("offline")} className={clsx("rounded-xl border-2 p-3 text-left", engine === "offline" ? "border-brand bg-brand-soft" : "border-line-soft")}>
                    <div className="flex items-center gap-1.5 font-bold">
                      <Cpu className="h-4 w-4" /> Offline generator
                    </div>
                    <div className="mt-1 text-xs text-fg-muted">Rule-based: builds flashcards, fill-ins, matching questions and summaries only from definitions, equations and bullet points in your text. Fewer, simpler posts.</div>
                  </button>
                </div>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-fg-muted">Focus (optional)</span>
                  <input value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. emphasize derivations, skip history" className="input" disabled={engine === "offline"} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-fg-muted">Up to {maxItems} posts</span>
                  <input type="range" min={10} max={80} step={5} value={maxItems} onChange={(e) => setMaxItems(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
                </label>
                {error && <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
                <button onClick={() => generate(doc.id)} disabled={busy !== null} className="btn btn-primary w-full py-3">
                  {busy === "generate" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate drafts for review"}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {documents.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-fg-muted">Your documents</h2>
          <div className="divide-y divide-line-soft rounded-2xl border border-line-soft">
            {documents.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                <FileText className="h-5 w-5 shrink-0 text-fg-muted" />
                <div className="min-w-0 flex-1">
                  <Link href={`/documents/${d.id}`} className="block truncate text-sm font-semibold hover:underline">
                    {d.title}
                  </Link>
                  <div className="text-xs text-fg-muted">
                    {d.status === "extracted" ? `${d.sectionCount} sections` : d.status === "failed" ? <span className="text-danger">{d.error ?? "Failed"}</span> : d.status} · {timeAgo(d.createdAt)}
                  </div>
                </div>
                {d.job ? (
                  <Link href={`/drafts/${d.job.id}`} className="btn btn-secondary btn-sm">
                    {d.job.status === "review" ? `Review ${d.job.itemCount}` : d.job.status === "completed" ? "Published" : d.job.status === "failed" ? "Failed" : "Generating…"}
                  </Link>
                ) : d.status === "extracted" ? (
                  <button onClick={() => generate(d.id)} className="btn btn-secondary btn-sm">
                    Generate
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
