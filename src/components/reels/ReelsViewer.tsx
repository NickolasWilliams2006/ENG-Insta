"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Heart, MessageCircle, Send, ArrowLeft } from "lucide-react";
import { api } from "@/lib/client/api";
import { compact } from "@/lib/format";
import { Avatar, Verified } from "@/components/ui/Avatar";
import { RichText } from "@/components/ui/RichText";
import { ReelBody } from "@/components/post/bodies/Reel";
import { useDwell } from "@/components/post/useDwell";
import { CommentsSheet } from "@/components/post/CommentsSheet";
import { ShareSheet } from "@/components/post/ShareSheet";
import type { PostView } from "@/lib/posts/view-types";
import type { ReelPayload } from "@/lib/posts/schema";

function ReelSlide({ post, narration }: { post: PostView; narration: boolean }) {
  const [liked, setLiked] = useState(post.viewer.liked);
  const [saved, setSaved] = useState(post.viewer.saved);
  const [likes, setLikes] = useState(post.counts.likes);
  const [comments, setComments] = useState(post.counts.comments);
  const [sheet, setSheet] = useState<"comments" | "share" | null>(null);
  const dwell = useDwell(post.id, true, { isQuestion: false, answered: () => false });

  const react = async (action: "like" | "save", on: boolean) => {
    if (action === "like") {
      setLiked(on);
      setLikes((n) => n + (on ? 1 : -1));
    } else setSaved(on);
    try {
      const r = await api<{ count: number }>(`/api/posts/${post.id}/react`, { action, on });
      if (action === "like") setLikes(r.count);
    } catch {
      if (action === "like") {
        setLiked(!on);
        setLikes((n) => n + (on ? -1 : 1));
      } else setSaved(!on);
    }
  };

  return (
    <section ref={dwell as React.Ref<HTMLElement>} className="relative h-full snap-start snap-always overflow-hidden bg-black">
      <ReelBody post={post} payload={post.payload as unknown as ReelPayload} answer={undefined as never} preview={false} fullscreen narrationDefault={narration} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-6 pt-20 pr-16 text-white">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link href={`/profile/${post.author.username}`} className="flex items-center gap-2">
            <Avatar user={post.author} size={32} />
            <span className="text-sm font-semibold">{post.author.username}</span>
            {post.author.isOfficial && <Verified />}
          </Link>
          <Link href={`/library/${post.course.id}${post.topic ? `?topic=${post.topic.id}` : ""}`} className="rounded-full border border-white/40 px-2 py-0.5 text-[11px] font-semibold">
            {post.course.emoji} {post.topic?.name ?? post.course.name}
          </Link>
        </div>
        <div className="pointer-events-auto mt-2 line-clamp-2 text-sm">
          <b>{post.title}</b> {post.caption && <span className="opacity-90">— {post.caption}</span>}
        </div>
        {post.source?.locator && (
          <div className="pointer-events-auto mt-1 text-[11px] opacity-70">
            Source: {post.source.documentTitle ?? "document"} · {post.source.locator}
          </div>
        )}
        {(post.payload as unknown as ReelPayload).summary && (
          <details className="pointer-events-auto mt-1 text-xs opacity-90">
            <summary className="cursor-pointer">Summary</summary>
            <div className="mt-1 [&_.katex]:text-white">
              <RichText>{(post.payload as unknown as ReelPayload).summary!}</RichText>
            </div>
          </details>
        )}
      </div>
      <div className="absolute bottom-24 right-3 flex flex-col items-center gap-5 text-white">
        <button onClick={() => react("like", !liked)} className="flex flex-col items-center gap-1" aria-label={liked ? "Unlike" : "Like"}>
          <Heart className={`h-7 w-7 ${liked ? "fill-heart text-heart" : ""}`} />
          <span className="text-xs font-semibold">{compact(likes)}</span>
        </button>
        <button onClick={() => setSheet("comments")} className="flex flex-col items-center gap-1" aria-label="Comments">
          <MessageCircle className="h-7 w-7" />
          <span className="text-xs font-semibold">{compact(comments)}</span>
        </button>
        <button onClick={() => setSheet("share")} aria-label="Share">
          <Send className="h-7 w-7" />
        </button>
        <button onClick={() => react("save", !saved)} aria-label={saved ? "Unsave" : "Save"}>
          <Bookmark className={`h-7 w-7 ${saved ? "fill-white" : ""}`} />
        </button>
      </div>
      <CommentsSheet postId={post.id} open={sheet === "comments"} onClose={() => setSheet(null)} onAdded={() => setComments((n) => n + 1)} />
      <ShareSheet post={post} open={sheet === "share"} onClose={() => setSheet(null)} onShared={() => {}} />
    </section>
  );
}

/** Full-height vertical reel player with scroll snapping (one reel per screen). */
export function ReelsViewer({ reels, narration }: { reels: PostView[]; narration: boolean }) {
  if (!reels.length)
    return (
      <div className="flex h-[calc(100dvh-7rem)] flex-col items-center justify-center gap-2 p-8 text-center md:h-dvh">
        <p className="font-semibold">No reels yet</p>
        <p className="max-w-xs text-sm text-fg-muted">Reels are generated from your uploaded lectures — upload a deck and pick the reels you want to publish.</p>
        <Link href="/upload" className="btn btn-primary btn-sm mt-2">
          Upload a lecture
        </Link>
      </div>
    );
  return (
    <div className="relative mx-auto h-[calc(100dvh-7rem)] max-w-[480px] md:h-dvh md:py-4">
      <Link href="/" className="absolute left-3 top-3 z-20 rounded-full bg-black/40 p-1.5 text-white backdrop-blur md:hidden" aria-label="Back">
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll md:rounded-2xl">
        {reels.map((r) => (
          <ReelSlide key={r.id} post={r} narration={narration} />
        ))}
      </div>
    </div>
  );
}
