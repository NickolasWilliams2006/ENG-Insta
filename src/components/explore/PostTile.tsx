import Link from "next/link";
import { BookOpen, Calculator, CheckCheck, Film, GalleryHorizontal, HelpCircle, Layers, LineChart, Sigma, Swords, TriangleAlert, PenLine, Heart, MessageCircle } from "lucide-react";
import type { PostView } from "@/lib/posts/view-types";
import { compact } from "@/lib/format";
import { toPlainText } from "@/lib/plain-text";
import { coverBackground, coverForPost } from "@/lib/media/covers";

const TYPE_META: Record<string, { icon: React.ElementType; label: string }> = {
  concept: { icon: BookOpen, label: "Concept" },
  reel: { icon: Film, label: "Reel" },
  mcq: { icon: HelpCircle, label: "Quiz" },
  truefalse: { icon: CheckCheck, label: "True / false" },
  fillblank: { icon: PenLine, label: "Fill in" },
  numeric: { icon: Calculator, label: "Problem" },
  flashcard: { icon: Layers, label: "Flashcard" },
  equation: { icon: Sigma, label: "Equation" },
  diagram: { icon: LineChart, label: "Diagram" },
  carousel: { icon: GalleryHorizontal, label: "Carousel" },
  mistake: { icon: TriangleAlert, label: "Common mistake" },
  challenge: { icon: Swords, label: "Challenge" },
  video: { icon: Film, label: "Video" },
};


function tileText(p: PostView): string {
  const x = p.payload as Record<string, unknown>;
  const s = (x.headline ?? x.question ?? x.statement ?? x.front ?? x.prompt ?? x.text ?? p.title) as string;
  return toPlainText(String(s));
}

/** Square explore-grid tile: course-colored gradient, type icon, the post's hook text, hover counts. */
export function PostTile({ post }: { post: PostView }) {
  const meta = TYPE_META[post.type] ?? TYPE_META.concept;
  const Icon = meta.icon;
  // Teaching formats show their cover art; questions stay on light tiles so the grid has rhythm.
  const cover = ["reel", "concept", "equation", "carousel", "video", "mistake"].includes(post.type) ? coverForPost(post) : null;
  const dark = !!cover || post.type === "reel" || post.type === "equation" || post.type === "video";
  return (
    <Link
      href={`/post/${post.id}`}
      className="group relative block aspect-square overflow-hidden"
      style={{
        background: cover
          ? coverBackground(cover, post.course.color, "", 0.62)
          : dark
          ? `radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, ${post.course.color} 65%, #000) 0%, #07070d 80%)`
          : `linear-gradient(140deg, color-mix(in srgb, ${post.course.color} 22%, var(--bg-elev)) 0%, color-mix(in srgb, ${post.course.color} 8%, var(--bg-elev)) 100%)`,
      }}
    >
      <div className={`flex h-full flex-col p-3 ${dark ? "text-white" : ""}`}>
        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide opacity-70">
          <Icon className="h-3 w-3" /> {meta.label}
        </div>
        <p className="mt-auto line-clamp-4 text-[13px] font-bold leading-snug sm:text-sm">{tileText(post)}</p>
        <div className="mt-1 truncate text-[10px] opacity-60">
          {post.course.emoji} {post.topic?.name ?? post.course.name}
        </div>
      </div>
      <div className="absolute inset-0 hidden items-center justify-center gap-5 bg-black/45 text-sm font-bold text-white group-hover:flex">
        <span className="flex items-center gap-1.5">
          <Heart className="h-5 w-5 fill-white" /> {compact(post.counts.likes)}
        </span>
        <span className="flex items-center gap-1.5">
          <MessageCircle className="h-5 w-5 fill-white" /> {compact(post.counts.comments)}
        </span>
      </div>
    </Link>
  );
}
