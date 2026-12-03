"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, LogOut, Plus, Trash2, UserPlus } from "lucide-react";
import { api } from "@/lib/client/api";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";

export function CreateGroupButton({ courses }: { courses: { id: string; name: string; emoji: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("📚");
  const [courseId, setCourseId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ groupId: string }>("/api/groups", { name, description, emoji, courseId: courseId || null });
      router.push(`/groups/${r.groupId}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <Plus className="h-4 w-4" /> New group
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="New study group">
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-[64px_1fr] gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Icon</span>
              <input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={8} className="input text-center text-lg" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-fg-muted">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder="Physics II study crew" className="input" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Description</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Course (optional)</span>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input">
              <option value="">— none —</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-fg-subtle">Groups are invite-only. Posts shared to the group are visible to members only.</p>
          {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create group
          </button>
        </form>
      </Sheet>
    </>
  );
}

export function JoinGroupForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const r = await api<{ groupId: string }>("/api/groups/join", { code });
          router.push(`/groups/${r.groupId}`);
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
      className="card p-4"
    >
      <label className="block text-sm font-semibold" htmlFor="invite">
        Have an invite code?
      </label>
      <div className="mt-2 flex gap-2">
        <input id="invite" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. K7Q2MX" maxLength={12} className="input font-mono uppercase tracking-widest" />
        <button disabled={busy || code.trim().length < 4} className="btn btn-secondary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Join
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </form>
  );
}

export function InviteCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(code).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 font-mono text-sm tracking-widest"
      aria-label="Copy invite code"
    >
      {code} {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4 text-fg-muted" />}
    </button>
  );
}

export function LeaveGroupButton({ groupId, owner }: { groupId: string; owner: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button
      onClick={async () => {
        if (!confirm(owner ? "Delete this group for everyone? Posts shared to it become private to their authors." : "Leave this group?")) return;
        setBusy(true);
        try {
          await api(`/api/groups/${groupId}`, undefined, "DELETE");
          toast(owner ? "Group deleted" : "You left the group", "info");
          router.push("/groups");
          router.refresh();
        } catch (e) {
          toast((e as Error).message, "error");
          setBusy(false);
        }
      }}
      disabled={busy}
      className="btn btn-ghost btn-sm text-danger"
    >
      {owner ? <Trash2 className="h-4 w-4" /> : <LogOut className="h-4 w-4" />} {owner ? "Delete group" : "Leave"}
    </button>
  );
}
