"use client";

import { useEffect, useState } from "react";
import { Link2, Share2, Swords, Layers, Loader2, Check } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Avatar } from "@/components/ui/Avatar";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { QUESTION_TYPES } from "@/lib/posts/schema";
import type { PostView, UserMini } from "@/lib/posts/view-types";

interface Social {
  friends: UserMini[];
  decks: { id: string; title: string }[];
}

export function ShareSheet({ post, open, onClose, onShared }: { post: PostView; open: boolean; onClose: () => void; onShared: () => void }) {
  const toast = useToast();
  const [social, setSocial] = useState<Social | null>(null);
  const [tab, setTab] = useState<"share" | "challenge" | "deck">("share");
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [newDeck, setNewDeck] = useState("");
  const canChallenge = (QUESTION_TYPES as string[]).includes(post.type);
  const url = typeof window !== "undefined" ? `${location.origin}/post/${post.id}` : "";

  useEffect(() => {
    if (open) api<Social>("/api/social").then(setSocial).catch(() => setSocial({ friends: [], decks: [] }));
  }, [open]);

  const copy = async () => {
    await navigator.clipboard?.writeText(url);
    onShared();
    toast("Link copied");
  };
  const native = async () => {
    try {
      await navigator.share({ title: post.title, url });
      onShared();
    } catch {}
  };
  const challenge = async (u: UserMini) => {
    setBusy(u.id);
    try {
      await api("/api/challenges", { postId: post.id, toUsername: u.username, message });
      setDone((d) => new Set(d).add(u.id));
      onShared();
      toast(`Challenge sent to @${u.username}`, "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };
  const addToDeck = async (deckId: string) => {
    setBusy(deckId);
    try {
      await api(`/api/decks/${deckId}`, { postId: post.id, on: true });
      setDone((d) => new Set(d).add(deckId));
      toast("Added to deck", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };
  const createDeck = async () => {
    if (!newDeck.trim()) return;
    setBusy("new");
    try {
      const r = await api<{ deckId: string }>("/api/decks", { title: newDeck.trim(), postIds: [post.id], courseId: post.course.id });
      setSocial((s) => (s ? { ...s, decks: [...s.decks, { id: r.deckId, title: newDeck.trim() }] } : s));
      setDone((d) => new Set(d).add(r.deckId));
      setNewDeck("");
      toast("Deck created", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const privateNote = post.visibility === "private" && post.viewer.isOwner;
  return (
    <Sheet open={open} onClose={onClose} title="Share">
      <div className="flex gap-1 border-b border-line-soft px-3 pt-2">
        {(["share", ...(canChallenge ? ["challenge"] : []), "deck"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t as typeof tab)} className={`flex-1 border-b-2 pb-2 text-sm font-semibold capitalize ${tab === t ? "border-fg" : "border-transparent text-fg-muted"}`}>
            {t === "deck" ? "Add to deck" : t === "challenge" ? "Challenge" : "Share"}
          </button>
        ))}
      </div>
      <div className="space-y-3 p-4">
        {privateNote && <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">This post is private — others can&apos;t open the link until you change its visibility.</p>}
        {tab === "share" && (
          <div className="grid grid-cols-2 gap-2">
            <button onClick={copy} className="btn btn-secondary">
              <Link2 className="h-4 w-4" /> Copy link
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button onClick={native} className="btn btn-secondary">
                <Share2 className="h-4 w-4" /> Share…
              </button>
            )}
          </div>
        )}
        {tab === "challenge" && (
          <>
            <p className="text-sm text-fg-muted">
              <Swords className="mr-1 inline h-4 w-4" /> Send this question to a friend. You&apos;ll be notified when they answer.
            </p>
            <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} placeholder="Add a message (optional)" className="input" />
            {!social && <Loader2 className="mx-auto h-5 w-5 animate-spin" />}
            {social?.friends.length === 0 && <p className="text-sm text-fg-muted">Follow classmates to challenge them.</p>}
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {social?.friends.map((u) => (
                <div key={u.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-soft">
                  <Avatar user={u} size={36} />
                  <div className="flex-1 leading-tight">
                    <div className="text-sm font-semibold">{u.username}</div>
                    <div className="text-xs text-fg-muted">{u.displayName}</div>
                  </div>
                  <button disabled={busy === u.id || done.has(u.id)} onClick={() => challenge(u)} className="btn btn-primary btn-sm">
                    {done.has(u.id) ? <Check className="h-4 w-4" /> : busy === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        {tab === "deck" && (
          <>
            <div className="space-y-1">
              {social?.decks.map((d) => (
                <button key={d.id} disabled={busy === d.id || done.has(d.id)} onClick={() => addToDeck(d.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-soft">
                  <Layers className="h-5 w-5 text-brand" />
                  <span className="flex-1 text-sm font-semibold">{d.title}</span>
                  {done.has(d.id) && <Check className="h-4 w-4 text-success" />}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={newDeck} onChange={(e) => setNewDeck(e.target.value)} placeholder="New deck name" className="input" />
              <button disabled={!newDeck.trim() || busy === "new"} onClick={createDeck} className="btn btn-primary">
                Create
              </button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
