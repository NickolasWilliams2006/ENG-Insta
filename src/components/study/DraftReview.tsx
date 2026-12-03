"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2, Sparkles, Cpu, Pencil, RefreshCw, Trash2, CheckCircle2, AlertTriangle, Lock, Users, Globe, UserCheck, FileText } from "lucide-react";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { PostCard } from "@/components/post/PostCard";
import { PostEditor } from "@/components/post/PostEditor";
import type { PostView } from "@/lib/posts/view-types";
import { toPlainText } from "@/lib/plain-text";

interface Job {
  id: string;
  status: "queued" | "running" | "review" | "completed" | "failed";
  progress: number;
  message: string | null;
  itemCount: number;
  engine: "claude" | "offline";
  error: string | null;
  stats: Record<string, unknown> | null;
}

type Vis = "private" | "followers" | "group" | "public";
const VIS: { v: Vis; label: string; icon: React.ComponentType<{ className?: string }>; hint: string }[] = [
  { v: "private", label: "Only me", icon: Lock, hint: "Added to your own feed" },
  { v: "group", label: "Study group", icon: Users, hint: "Members of one group" },
  { v: "followers", label: "Followers", icon: UserCheck, hint: "People who follow you" },
  { v: "public", label: "Public", icon: Globe, hint: "Anyone on Synapse" },
];

export function DraftReview({ jobId, documentTitle, documentId, instructor, topics, defaultVisibility }: { jobId: string; documentTitle: string; documentId: string | null; instructor: boolean; topics: { id: string; name: string }[]; defaultVisibility: string }) {
  const toast = useToast();
  const [job, setJob] = useState<Job | null>(null);
  const [posts, setPosts] = useState<PostView[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [vis, setVis] = useState<Vis>((defaultVisibility as Vis) === "public" && instructor ? "private" : ((defaultVisibility as Vis) ?? "private"));
  const [groups, setGroups] = useState<{ id: string; name: string; emoji: string }[]>([]);
  const [groupId, setGroupId] = useState<string>("");
  const [versions, setVersions] = useState<Record<string, number>>({});

  const poll = useCallback(async () => {
    const r = await api<{ job: Job; posts?: PostView[] }>(`/api/jobs/${jobId}?posts=1`);
    setJob(r.job);
    if (r.posts) {
      setPosts(r.posts);
      // Nothing starts selected: the learner picks what to publish after reviewing it.
      const draftIds = new Set(r.posts.filter((p) => p.status === "draft").map((p) => p.id));
      setSelected((s) => new Set([...s].filter((id) => draftIds.has(id))));
    }
    return r.job;
  }, [jobId]);

  useEffect(() => {
    let alive = true;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      try {
        const j = await poll();
        if (alive && (j.status === "queued" || j.status === "running")) t = setTimeout(loop, 1500);
      } catch (e) {
        toast((e as Error).message, "error");
      }
    };
    loop();
    api<{ groups: { id: string; name: string; emoji: string }[] }>("/api/social").then((r) => {
      setGroups(r.groups);
      setGroupId(r.groups[0]?.id ?? "");
    });
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [poll, toast]);

  const drafts = posts.filter((p) => p.status === "draft");
  const published = posts.filter((p) => p.status === "published");
  const toggle = (id: string) => setSelected((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set(s).add(id)));
  const replace = (p: PostView) => {
    setPosts((ps) => ps.map((x) => (x.id === p.id ? p : x)));
    setVersions((v) => ({ ...v, [p.id]: (v[p.id] ?? 0) + 1 }));
  };

  const regenerate = async (p: PostView) => {
    const instruction = prompt("Optional: how should it change? (e.g. 'make it harder', 'use a numeric example'). Leave blank to just try again.") ?? undefined;
    if (instruction === undefined) return;
    setBusy(p.id);
    try {
      const r = await api<{ post: PostView }>(`/api/drafts/${p.id}/regenerate`, { instruction: instruction || undefined });
      replace(r.post);
      toast("Regenerated", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };
  const remove = async (p: PostView) => {
    setBusy(p.id);
    try {
      await api(`/api/posts/${p.id}`, undefined, "DELETE");
      setPosts((ps) => ps.filter((x) => x.id !== p.id));
      setSelected((s) => new Set([...s].filter((x) => x !== p.id)));
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };
  const publish = async () => {
    const ids = [...selected].filter((id) => drafts.some((d) => d.id === id));
    if (!ids.length) return;
    setBusy("publish");
    try {
      const r = await api<{ published: number }>("/api/drafts/publish", { postIds: ids, visibility: vis, groupId: vis === "group" ? groupId : null, jobId });
      toast(`Published ${r.published} post${r.published === 1 ? "" : "s"} · ${VIS.find((x) => x.v === vis)?.label}`, "success");
      setSelected(new Set());
      await poll();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  if (!job) return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-fg-muted" />;

  const stats = job.stats ?? {};
  return (
    <div className="space-y-5">
      <div className="px-4 sm:px-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-fg-muted">
          {job.engine === "claude" ? <Sparkles className="h-4 w-4 text-brand" /> : <Cpu className="h-4 w-4" />}
          {job.engine === "claude" ? "Generated with Claude" : "Offline generator"}
          {documentId && (
            <Link href={`/documents/${documentId}`} className="flex items-center gap-1 hover:text-fg">
              · <FileText className="h-3.5 w-3.5" /> {documentTitle}
            </Link>
          )}
        </div>
        <h1 className="mt-1 text-2xl font-extrabold">Review your drafts</h1>
        <p className="text-sm text-fg-muted">Nothing is published until you choose. Edit, regenerate or delete anything that isn&apos;t right — every post links back to its source.</p>
      </div>

      {(job.status === "queued" || job.status === "running") && (
        <div className="mx-4 rounded-2xl border border-line-soft p-5 sm:mx-0">
          <div className="flex items-center gap-2 font-semibold">
            <Loader2 className="h-4 w-4 animate-spin" /> {job.message ?? "Working…"}
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div className="brand-gradient h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(4, job.progress * 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-fg-muted">You can leave this page — you&apos;ll get a notification when drafts are ready.</p>
        </div>
      )}
      {job.status === "failed" && (
        <div className="mx-4 rounded-2xl bg-danger-soft p-4 text-sm text-danger sm:mx-0">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4" /> Generation failed
          </div>
          <p className="mt-1">{job.error}</p>
          <Link href="/upload" className="btn btn-secondary btn-sm mt-3">
            Back to uploads
          </Link>
        </div>
      )}

      {(job.status === "review" || job.status === "completed") && (
        <>
          <div className="mx-4 grid grid-cols-3 gap-2 text-center sm:mx-0">
            <Stat n={drafts.length} label="To review" />
            <Stat n={published.length} label="Published" />
            <Stat n={posts.filter((p) => p.uncertaintyNote || (p.source && !p.source.verified)).length} label="Need a closer look" warn />
          </div>
          {typeof stats.limitations === "string" && <p className="mx-4 rounded-xl bg-soft px-3 py-2 text-xs text-fg-muted sm:mx-0">{stats.limitations}</p>}

          {drafts.length > 0 && (
            <div className="sticky top-12 z-30 mx-0 space-y-3 border-y border-line-soft bg-bg/95 px-4 py-3 backdrop-blur md:top-0 sm:rounded-2xl sm:border">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--brand)]"
                    checked={drafts.length > 0 && drafts.every((d) => selected.has(d.id))}
                    onChange={(e) => setSelected(e.target.checked ? new Set(drafts.map((d) => d.id)) : new Set())}
                  />
                  {selected.size ? `${selected.size} of ${drafts.length} selected` : "Select all"}
                </label>
                <button onClick={publish} disabled={!selected.size || busy === "publish" || (vis === "group" && !groupId)} className="btn btn-primary btn-sm ml-auto">
                  {busy === "publish" && <Loader2 className="h-4 w-4 animate-spin" />} {selected.size ? `Publish ${selected.size}` : "Select posts to publish"}
                </button>
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto">
                {VIS.map((o) => {
                  const disabled = instructor && (o.v === "public" || o.v === "followers");
                  return (
                    <button key={o.v} disabled={disabled} onClick={() => setVis(o.v)} data-active={vis === o.v} className={clsx("chip", disabled && "opacity-40")} title={disabled ? "Instructor material can't be shared publicly" : o.hint}>
                      <o.icon className="h-3.5 w-3.5" /> {o.label}
                    </button>
                  );
                })}
                {vis === "group" && (
                  <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="input !w-auto !py-1 text-sm">
                    {groups.length === 0 && <option value="">No groups yet</option>}
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.emoji} {g.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {posts.map((p) => (
              <div key={p.id} className={clsx("relative", p.status === "published" && "opacity-70")}>
                <div className="mb-2 flex items-center gap-2 px-4 sm:px-0">
                  {p.status === "draft" ? (
                    <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.title}`} />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.title}</span>
                  {p.status === "draft" && (
                    <div className="flex gap-1">
                      <IconBtn label="Edit" onClick={() => setEditing(editing === p.id ? null : p.id)}>
                        <Pencil className="h-4 w-4" />
                      </IconBtn>
                      <IconBtn label="Regenerate" onClick={() => regenerate(p)} disabled={busy === p.id}>
                        {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                      </IconBtn>
                      <IconBtn label="Delete" onClick={() => remove(p)} disabled={busy === p.id} danger>
                        <Trash2 className="h-4 w-4" />
                      </IconBtn>
                    </div>
                  )}
                </div>
                {editing === p.id ? (
                  <div className="card overflow-hidden">
                    <PostEditor
                      post={p}
                      topics={topics}
                      onSaved={(np) => {
                        replace(np);
                        setEditing(null);
                      }}
                      onCancel={() => setEditing(null)}
                    />
                  </div>
                ) : (
                  <PostCard key={versions[p.id] ?? 0} post={p} preview tracking={false} showReason={false} />
                )}
                {p.source?.excerpt && (
                  <blockquote className="mx-4 mt-2 border-l-2 border-line pl-3 text-xs text-fg-muted sm:mx-0">
                    <span className="font-semibold">{p.source.locator}:</span> “{toPlainText(p.source.excerpt)}”
                  </blockquote>
                )}
              </div>
            ))}
          </div>
          {job.status === "completed" && (
            <div className="rounded-2xl bg-success-soft p-4 text-center text-sm text-success">
              All drafts handled. <Link href="/" className="font-bold underline">Go to your feed</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ n, label, warn }: { n: number; label: string; warn?: boolean }) {
  return (
    <div className="rounded-2xl border border-line-soft py-3">
      <div className={clsx("text-xl font-extrabold", warn && n > 0 && "text-warning")}>{n}</div>
      <div className="text-xs text-fg-muted">{label}</div>
    </div>
  );
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className={clsx("rounded-lg p-1.5 hover:bg-muted disabled:opacity-40", danger && "hover:text-danger")}>
      {children}
    </button>
  );
}
