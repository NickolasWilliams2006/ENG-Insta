import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getDeck } from "@/lib/services/social";
import { PostCard } from "@/components/post/PostCard";

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const d = getDeck(user.id, id);
  if (!d) notFound();
  return (
    <div className="mx-auto max-w-[470px] pb-16 sm:pt-8">
      <header className="px-4 pt-4 sm:px-0">
        <h1 className="text-xl font-extrabold tracking-tight">{d.deck.title}</h1>
        <p className="text-sm text-fg-muted">
          Deck by{" "}
          {d.owner && (
            <Link href={`/profile/${d.owner.username}`} className="font-semibold text-fg hover:underline">
              @{d.owner.username}
            </Link>
          )}{" "}
          · {d.posts.length} card{d.posts.length === 1 ? "" : "s"} · {d.deck.visibility}
        </p>
        {d.deck.description && <p className="mt-2 text-sm">{d.deck.description}</p>}
        <p className="mt-2 text-xs text-fg-subtle">Answering cards here schedules them in your own spaced-repetition reviews.</p>
      </header>
      <div className="mt-6 space-y-4 sm:space-y-6">
        {d.posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
        {d.posts.length === 0 && <p className="px-4 text-sm text-fg-muted sm:px-0">This deck is empty. Add posts from their share menu.</p>}
      </div>
    </div>
  );
}
