"use client";

import Link from "next/link";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreHorizontal,
  FileText,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Lock,
  Globe,
  Users,
  UserCheck,
  Clock,
  Flame,
  Target,
  TrendingUp,
  Compass,
  Star,
  Brain,
  GraduationCap,
} from "lucide-react";
import { Avatar, Verified } from "@/components/ui/Avatar";
import { RichText } from "@/components/ui/RichText";
import { api } from "@/lib/client/api";
import { track } from "@/lib/client/telemetry";
import { compact, timeAgo } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { QUESTION_TYPES, POST_TYPE_LABELS } from "@/lib/posts/schema";
import type { FeedReason, PostView, ReasonKind } from "@/lib/posts/view-types";
import { PostBody } from "./PostBody";
import { useAnswer } from "./useAnswer";
import { useDwell } from "./useDwell";
import { CommentsSheet } from "./CommentsSheet";
import { ShareSheet } from "./ShareSheet";
import type { AnswerResult } from "./types";
import { toPlainText } from "@/lib/plain-text";

const REASON_ICON: Record<ReasonKind, React.ComponentType<{ className?: string }>> = {
  review: Clock,
  forgetting: Brain,
  weak: Target,
  misconception: AlertTriangle,
  exam: GraduationCap,
  new: Sparkles,
  level_up: TrendingUp,
  social: UserCheck,
  explore: Compass,
  interest: Star,
};

const ORIGIN_LABEL: Partial<Record<PostView["origin"], { text: string; cls: string }>> = {
  ai: { text: "AI-generated", cls: "bg-brand-soft text-brand" },
  offline: { text: "Auto-generated", cls: "bg-muted text-fg-muted" },
  instructor: { text: "Instructor material", cls: "bg-success-soft text-success" },
};

const DOUBLE_TAP_TYPES = new Set(["concept", "equation", "carousel", "mistake", "diagram"]);

export interface PostCardProps {
  post: PostView;
  reason?: FeedReason | null;
  showReason?: boolean;
  tracking?: boolean;
  preview?: boolean;
  narration?: boolean;
  context?: "feed" | "review" | "challenge";
  challengeId?: string;
  onAnswered?: (r: AnswerResult) => void;
  onDeleted?: () => void;
  footer?: React.ReactNode;
}

export function PostCard({ post, reason, showReason = true, tracking = true, preview, narration, context, challengeId, onAnswered, onDeleted, footer }: PostCardProps) {
  const router = useRouter();
  const toast = useToast();
  const [liked, setLiked] = useState(post.viewer.liked);
  const [saved, setSaved] = useState(post.viewer.saved);
  const [likes, setLikes] = useState(post.counts.likes);
  const [comments, setComments] = useState(post.counts.comments);
  const [heart, setHeart] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [menu, setMenu] = useState(false);
  const [captionOpen, setCaptionOpen] = useState(false);
  const answer = useAnswer(post.id, { preview, context, challengeId, onAnswered });
  const isQuestion = (QUESTION_TYPES as string[]).includes(post.type);
  const dwellRef = useDwell(post.id, tracking && !preview, { isQuestion, answered: () => !!answer.result });

  const react = useCallback(
    async (action: "like" | "save", on: boolean) => {
      if (preview) return;
      if (action === "like") {
        setLiked(on);
        setLikes((n) => n + (on ? 1 : -1));
      } else setSaved(on);
      try {
        const r = await api<{ count: number }>(`/api/posts/${post.id}/react`, { action, on });
        if (action === "like") setLikes(r.count);
        if (action === "save") toast(on ? "Saved to your collection" : "Removed from saved");
      } catch (e) {
        if (action === "like") setLiked(!on);
        else setSaved(!on);
        toast((e as Error).message, "error");
      }
    },
    [post.id, preview, toast],
  );

  const doubleTap = () => {
    if (!DOUBLE_TAP_TYPES.has(post.type)) return;
    setHeart((h) => h + 1);
    if (!liked) react("like", true);
  };

  const remove = async () => {
    if (!confirm("Delete this post? This can't be undone.")) return;
    await api(`/api/posts/${post.id}`, undefined, "DELETE").catch((e) => toast(e.message, "error"));
    toast("Post deleted");
    onDeleted?.();
    router.refresh();
  };

  const visIcon = post.visibility === "private" ? Lock : post.visibility === "public" ? Globe : post.visibility === "group" ? Users : UserCheck;
  const VisIcon = visIcon;
  const origin = ORIGIN_LABEL[post.origin];
  const ReasonIcon = reason ? REASON_ICON[reason.kind] ?? Flame : null;
  const longCaption = post.caption.length > 140;

  return (
    <article ref={dwellRef as React.RefObject<HTMLElement>} className="border-b border-line-soft pb-4 sm:rounded-lg sm:border sm:pb-3" data-post-id={post.id}>
      {/* Header */}
      <header className="flex items-center gap-3 px-3 py-2.5">
        <Link href={`/profile/${post.author.username}`} className="shrink-0">
          <Avatar user={post.author} size={34} ring={post.author.isOfficial} />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1 text-[14px]">
            <Link href={`/profile/${post.author.username}`} className="truncate font-semibold hover:opacity-70">
              {post.author.username}
            </Link>
            {post.author.isOfficial && <Verified />}
            <span className="text-fg-muted">• {timeAgo(post.createdAt)}</span>
          </div>
          <div className="flex items-center gap-1 truncate text-[12px] text-fg-muted">
            <Link href={`/library/${post.course.id}`} className="truncate hover:text-fg">
              {post.course.emoji} {post.course.code || post.course.name}
            </Link>
            {post.topic && (
              <>
                <span>·</span>
                <Link href={`/library/${post.course.id}?topic=${post.topic.id}`} className="truncate hover:text-fg">
                  {post.topic.name}
                </Link>
              </>
            )}
          </div>
        </div>
        {origin && <span className={clsx("hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline", origin.cls)}>{origin.text}</span>}
        {post.viewer.isOwner && <VisIcon className="h-3.5 w-3.5 text-fg-muted" aria-label={`Visibility: ${post.visibility}`} />}
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} className="rounded-full p-1 hover:bg-muted" aria-label="More options">
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {menu && (
            <div className="animate-rise absolute right-0 top-8 z-20 w-48 overflow-hidden rounded-xl border border-line-soft bg-elev py-1 text-sm shadow-xl" onMouseLeave={() => setMenu(false)}>
              <Link href={`/post/${post.id}`} className="block px-4 py-2 hover:bg-muted">
                Go to post
              </Link>
              <button
                className="block w-full px-4 py-2 text-left hover:bg-muted"
                onClick={() => {
                  navigator.clipboard?.writeText(`${location.origin}/post/${post.id}`);
                  toast("Link copied");
                  setMenu(false);
                }}
              >
                Copy link
              </button>
              {post.viewer.isOwner && (
                <>
                  <Link href={`/post/${post.id}?edit=1`} className="block px-4 py-2 hover:bg-muted">
                    Edit
                  </Link>
                  <button onClick={remove} className="block w-full px-4 py-2 text-left text-danger hover:bg-muted">
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Media / interactive body */}
      <div className="relative overflow-hidden border-y border-line-soft sm:border-x-0" onDoubleClick={doubleTap}>
        <PostBody post={post} answer={answer} preview={preview} narration={narration} />
        {heart > 0 && (
          <Heart key={heart} className="animate-heart pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 fill-white text-white drop-shadow-xl" />
        )}
      </div>

      {/* Actions */}
      {!preview && (
        <div className="flex items-center gap-4 px-3 pt-2.5">
          <button onClick={() => react("like", !liked)} aria-label={liked ? "Unlike" : "Like"} aria-pressed={liked} className="transition active:scale-90">
            <Heart className={clsx("h-6 w-6", liked ? "animate-pop fill-heart text-heart" : "hover:text-fg-muted")} />
          </button>
          <button onClick={() => setShowComments(true)} aria-label="Comments" className="transition hover:text-fg-muted active:scale-90">
            <MessageCircle className="h-6 w-6 -scale-x-100" />
          </button>
          <button onClick={() => setShowShare(true)} aria-label="Share" className="transition hover:text-fg-muted active:scale-90">
            <Send className="h-6 w-6" />
          </button>
          <span className="ml-1 text-xs text-fg-subtle">{POST_TYPE_LABELS[post.type]}</span>
          <span className="flex gap-0.5" aria-label={`Difficulty ${post.difficulty} of 5`} title={`Difficulty ${post.difficulty}/5`}>
            {[1, 2, 3, 4, 5].map((d) => (
              <span key={d} className={clsx("h-1.5 w-1.5 rounded-full", d <= post.difficulty ? "bg-fg-muted" : "bg-line")} />
            ))}
          </span>
          <button onClick={() => react("save", !saved)} aria-label={saved ? "Unsave" : "Save"} aria-pressed={saved} className="ml-auto transition active:scale-90">
            <Bookmark className={clsx("h-6 w-6", saved && "fill-fg")} />
          </button>
        </div>
      )}

      <div className="space-y-1.5 px-3 pt-2 text-[14px]">
        {!preview && likes > 0 && <div className="font-semibold">{compact(likes)} {likes === 1 ? "like" : "likes"}</div>}
        {post.caption && (
          <div className={clsx(!captionOpen && longCaption && "line-clamp-2")}>
            <Link href={`/profile/${post.author.username}`} className="mr-1.5 font-semibold">
              {post.author.username}
            </Link>
            <span className="text-fg">{post.caption}</span>
          </div>
        )}
        {longCaption && !captionOpen && (
          <button onClick={() => setCaptionOpen(true)} className="text-fg-muted">
            more
          </button>
        )}

        {/* Learning metadata: why you're seeing this, where it came from, how sure the AI was */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {showReason && reason && ReasonIcon && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand" title="Why you're seeing this">
              <ReasonIcon className="h-3 w-3" />
              {reason.label}
            </span>
          )}
          {post.source && (
            <SourceChip source={post.source} />
          )}
          {origin && <span className={clsx("rounded-full px-2 py-0.5 text-[11px] font-semibold sm:hidden", origin.cls)}>{origin.text}</span>}
        </div>
        {post.uncertaintyNote && (
          <div className="flex gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1.5 text-[12px] text-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>Check this:</strong> {post.uncertaintyNote}
            </span>
          </div>
        )}
        {!preview && comments > 0 && (
          <button onClick={() => setShowComments(true)} className="block text-fg-muted">
            View {comments === 1 ? "1 comment" : `all ${comments} comments`}
          </button>
        )}
        {footer}
      </div>

      {showComments && (
        <CommentsSheet
          postId={post.id}
          open={showComments}
          onClose={() => setShowComments(false)}
          onAdded={() => setComments((c) => c + 1)}
        />
      )}
      {showShare && (
        <ShareSheet
          post={post}
          open={showShare}
          onClose={() => setShowShare(false)}
          onShared={() => track(post.id, "share")}
        />
      )}
    </article>
  );
}

export function SourceChip({ source }: { source: NonNullable<PostView["source"]> }) {
  const label = source.documentTitle ? `${source.documentTitle}${source.locator ? ` · ${source.locator}` : ""}` : `Private notes${source.locator ? ` · ${source.locator}` : ""}`;
  const chip = (
    <span
      className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-fg-muted hover:text-fg"
      title={source.excerpt ? `"${toPlainText(source.excerpt)}"` : undefined}
    >
      <FileText className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
      {source.verified ? (
        <ShieldCheck className="h-3 w-3 shrink-0 text-success" aria-label="Quote verified against the source" />
      ) : (
        <span className="text-warning" title="The supporting quote couldn't be matched exactly in the source">
          ·unverified
        </span>
      )}
    </span>
  );
  if (!source.documentId || !source.documentTitle) return chip;
  return (
    <Link href={`/documents/${source.documentId}${source.locator ? `?at=${encodeURIComponent(source.locator)}` : ""}`} className="max-w-full">
      {chip}
    </Link>
  );
}
