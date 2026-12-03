"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Avatar, Verified } from "@/components/ui/Avatar";
import { api } from "@/lib/client/api";
import { timeAgo } from "@/lib/format";
import type { UserMini } from "@/lib/posts/view-types";

interface Comment {
  id: string;
  body: string;
  createdAt: number;
  user: UserMini;
}

export function CommentsSheet({ postId, open, onClose, onAdded }: { postId: string; open: boolean; onClose: () => void; onAdded: () => void }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    api<{ comments: Comment[] }>(`/api/posts/${postId}/comments`)
      .then((r) => setComments(r.comments))
      .catch((e) => setError(e.message));
  }, [open, postId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const r = await api<{ comment: Comment }>(`/api/posts/${postId}/comments`, { body: text });
      setComments((c) => [...(c ?? []), r.comment]);
      setText("");
      onAdded();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Comments">
      <div className="min-h-48 space-y-4 px-4 py-4">
        {!comments && !error && <Loader2 className="mx-auto h-5 w-5 animate-spin text-fg-muted" />}
        {comments?.length === 0 && (
          <div className="py-8 text-center">
            <div className="text-lg font-bold">No comments yet</div>
            <div className="text-sm text-fg-muted">Ask a question or share a trick that helped you.</div>
          </div>
        )}
        {comments?.map((c) => (
          <div key={c.id} className="flex gap-3">
            <Link href={`/profile/${c.user.username}`}>
              <Avatar user={c.user} size={32} />
            </Link>
            <div className="text-[14px] leading-snug">
              <Link href={`/profile/${c.user.username}`} className="mr-1.5 font-semibold">
                {c.user.username}
              </Link>
              {c.user.isOfficial && <Verified className="mr-1" />}
              <span className="whitespace-pre-wrap">{c.body}</span>
              <div className="mt-0.5 text-xs text-fg-muted">{timeAgo(c.createdAt)}</div>
            </div>
          </div>
        ))}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
      <form onSubmit={send} className="sticky bottom-0 flex gap-2 border-t border-line-soft bg-elev px-3 py-2.5">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Add a comment…" className="flex-1 bg-transparent text-[14px] outline-none" aria-label="Comment" />
        <button disabled={!text.trim() || sending} className="text-sm font-bold text-brand disabled:opacity-40">
          Post
        </button>
      </form>
    </Sheet>
  );
}
