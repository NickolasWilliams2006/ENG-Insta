"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ArrowUp, FileText, Loader2, MessageSquarePlus, Square, Trash2, Sparkles, Info } from "lucide-react";
import { api, tzOffset } from "@/lib/client/api";
import { RichText } from "@/components/ui/RichText";
import { timeAgo } from "@/lib/format";
import { toPlainText } from "@/lib/plain-text";

type Mode = "ask" | "hint" | "explain" | "plan";
interface Citation {
  n: number;
  documentId: string | null;
  documentTitle: string;
  locator: string;
  excerpt: string;
  postId?: string;
}
interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[] | null;
  engine?: string | null;
  relatedPosts?: { id: string; title: string; type: string }[];
  streaming?: boolean;
}
interface Thread {
  id: string;
  title: string;
  updatedAt: number;
}

const MODES: { m: Mode; label: string; hint: string }[] = [
  { m: "ask", label: "Ask", hint: "Answer grounded in your documents" },
  { m: "hint", label: "Hint first", hint: "Nudges before answers — you do the thinking" },
  { m: "explain", label: "Step by step", hint: "Worked explanation with every step" },
  { m: "plan", label: "Study plan", hint: "A plan from your exams, due cards and weak topics" },
];

const STARTERS = [
  { mode: "hint" as Mode, text: "Give me a hint for finding the induced EMF in a rotating loop" },
  { mode: "explain" as Mode, text: "Explain Lenz's law step by step" },
  { mode: "plan" as Mode, text: "Make me a study plan for my next exam" },
  { mode: "ask" as Mode, text: "What's the difference between a limit and a derivative?" },
];

export function Assistant({ courses }: { courses: { id: string; name: string; emoji: string }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [ai, setAi] = useState<{ available: boolean } | null>(null);
  const [threadId, setThreadId] = useState<string | null>(params.get("thread"));
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(params.get("q") ?? "");
  const [mode, setMode] = useState<Mode>("ask");
  const [courseId, setCourseId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    const r = await api<{ threads: Thread[]; ai: { available: boolean } }>("/api/assistant");
    setThreads(r.threads);
    setAi(r.ai);
  }, []);

  useEffect(() => {
    loadThreads().catch((e) => setError((e as Error).message));
  }, [loadThreads]);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      return;
    }
    if (busy) return; // the stream owns the message list
    api<{ messages: Msg[] }>(`/api/assistant/threads/${threadId}`)
      .then((r) => setMessages(r.messages))
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const selectThread = (id: string | null) => {
    abort.current?.abort();
    setThreadId(id);
    setError(null);
    router.replace(id ? `/assistant?thread=${id}` : "/assistant", { scroll: false });
  };

  const send = async (text = input, m = mode) => {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setError(null);
    setBusy(true);
    const assistantId = `a-${Date.now()}`;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content: message }, { id: assistantId, role: "assistant", content: "", streaming: true }]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, message, courseId: courseId || null, mode: m, tzOffset: tzOffset() }),
        signal: ctrl.signal,
      });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "The assistant is unavailable right now");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      const patch = (fn: (m: Msg) => Msg) => setMessages((prev) => prev.map((x) => (x.id === assistantId ? fn(x) : x)));
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === "meta") {
            if (!threadId) {
              setThreadId(ev.threadId);
              router.replace(`/assistant?thread=${ev.threadId}`, { scroll: false });
            }
            patch((x) => ({ ...x, citations: ev.citations, engine: ev.engine, relatedPosts: ev.relatedPosts }));
          } else if (ev.type === "delta") {
            patch((x) => ({ ...x, content: x.content + ev.text }));
          } else if (ev.type === "done") {
            patch((x) => ({ ...x, streaming: false }));
          }
        }
      }
      patch((x) => ({ ...x, streaming: false }));
      loadThreads().catch(() => {});
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
      setMessages((prev) => prev.map((x) => (x.id === assistantId ? { ...x, streaming: false, content: x.content || "_Stopped._" } : x)));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  };

  const removeThread = async (id: string) => {
    if (!confirm("Delete this conversation?")) return;
    await api(`/api/assistant/threads/${id}`, undefined, "DELETE");
    if (id === threadId) selectThread(null);
    loadThreads();
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] max-w-[1100px] md:h-dvh">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line-soft lg:flex">
        <div className="p-3">
          <button onClick={() => selectThread(null)} className="btn btn-secondary w-full justify-start">
            <MessageSquarePlus className="h-4 w-4" /> New conversation
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {threads.map((t) => (
            <div key={t.id} className={clsx("group flex items-center rounded-lg", t.id === threadId ? "bg-muted" : "hover:bg-soft")}>
              <button onClick={() => selectThread(t.id)} className="min-w-0 flex-1 px-3 py-2 text-left">
                <span className="block truncate text-sm">{t.title}</span>
                <span className="block text-[11px] text-fg-subtle">{timeAgo(t.updatedAt)}</span>
              </button>
              <button onClick={() => removeThread(t.id)} className="mr-1 hidden rounded p-1.5 text-fg-subtle hover:text-danger group-hover:block" aria-label="Delete conversation">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {threads.length === 0 && <p className="px-3 py-2 text-xs text-fg-subtle">No conversations yet.</p>}
        </nav>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b border-line-soft px-4 py-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-brand" />
          <h1 className="whitespace-nowrap font-semibold">
            <span className="sm:hidden">Assistant</span>
            <span className="hidden sm:inline">Study assistant</span>
          </h1>
          {ai && (
            <span className={clsx("whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold", ai.available ? "bg-brand-soft text-brand" : "bg-muted text-fg-muted")}>
              {ai.available ? "Claude" : "Offline mode"}
            </span>
          )}
          <div className="min-w-0 flex-1" />
          <button onClick={() => selectThread(null)} className="btn btn-ghost btn-sm shrink-0 lg:hidden" aria-label="New conversation">
            <MessageSquarePlus className="h-4 w-4" />
          </button>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input order-last w-full py-2 text-sm sm:order-none sm:w-auto sm:max-w-[200px] sm:py-1.5 sm:text-xs" aria-label="Limit to course">
            <option value="">All my courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-xl text-center">
              <div className="brand-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-3 text-xl font-bold">What are you working on?</h2>
              <p className="mt-1 text-sm text-fg-muted">Answers are grounded in your uploaded notes and course material, with numbered sources. If your documents don&apos;t cover it, it says so.</p>
              {ai && !ai.available && (
                <p className="mx-auto mt-4 flex max-w-md items-start gap-2 rounded-xl bg-soft px-3 py-2 text-left text-xs text-fg-muted">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Offline mode: replies quote the most relevant passages from your documents and can build study plans, but don&apos;t write new explanations. Set ANTHROPIC_API_KEY on the server for full answers.
                </p>
              )}
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => (
                  <button key={s.text} onClick={() => { setMode(s.mode); send(s.text, s.mode); }} className="card p-3 text-left text-sm transition hover:bg-soft">
                    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-fg-subtle">{MODES.find((m) => m.m === s.mode)?.label}</span>
                    {s.text}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-6">
              {messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] text-white">{m.content}</div>
                  </div>
                ) : (
                  <div key={m.id} className="space-y-3">
                    <div className="prose-post text-[15px]">
                      {m.content ? <RichText>{m.content}</RichText> : m.streaming ? <Loader2 className="h-4 w-4 animate-spin text-fg-muted" /> : null}
                      {m.streaming && m.content && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-fg-muted align-middle" />}
                    </div>
                    {!!m.citations?.length && (
                      <div>
                        <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-fg-subtle">Sources</div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {m.citations.map((c) => (
                            <Link
                              key={c.n}
                              href={c.documentId ? `/documents/${c.documentId}?at=${encodeURIComponent(c.locator)}` : "#"}
                              className="rounded-xl border border-line-soft p-2.5 text-xs transition hover:bg-soft"
                            >
                              <span className="flex items-center gap-1.5 font-semibold">
                                <span className="rounded bg-muted px-1.5 tabular-nums">{c.n}</span>
                                <FileText className="h-3.5 w-3.5 text-fg-muted" />
                                <span className="truncate">{c.documentTitle}</span>
                                <span className="shrink-0 text-fg-subtle">· {c.locator}</span>
                              </span>
                              <span className="mt-1 line-clamp-2 block text-fg-muted">{toPlainText(c.excerpt)}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                    {!!m.relatedPosts?.length && (
                      <div className="flex flex-wrap gap-2">
                        {m.relatedPosts.map((p) => (
                          <Link key={p.id} href={`/post/${p.id}`} className="chip">
                            Practice: {p.title}
                          </Link>
                        ))}
                      </div>
                    )}
                    {m.engine === "offline" && !m.streaming && <div className="text-[11px] text-fg-subtle">Offline reply — quoted from your documents, not newly written.</div>}
                  </div>
                ),
              )}
              <div ref={bottom} />
            </div>
          )}
        </div>

        <div className="border-t border-line-soft px-4 pb-4 pt-3">
          <div className="mx-auto max-w-2xl">
            <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
              {MODES.map((x) => (
                <button key={x.m} data-active={mode === x.m} onClick={() => setMode(x.m)} title={x.hint} className="chip shrink-0">
                  {x.label}
                </button>
              ))}
            </div>
            {error && <p className="mb-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-end gap-2 rounded-2xl border border-line bg-elev p-2 focus-within:border-brand"
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                maxLength={4000}
                placeholder={MODES.find((x) => x.m === mode)?.hint}
                className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none"
              />
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()} className="btn btn-secondary h-10 w-10 p-0" aria-label="Stop">
                  <Square className="h-4 w-4" />
                </button>
              ) : (
                <button type="submit" disabled={!input.trim()} className="btn btn-primary h-10 w-10 p-0" aria-label="Send">
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </form>
            <p className="mt-1.5 text-center text-[11px] text-fg-subtle">Check important facts against your sources — the assistant can be wrong.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
