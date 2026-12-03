import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { Bookmark, Grid3X3, Layers, Award, Settings, Flame } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getProfile } from "@/lib/services/social";
import { BADGES } from "@/lib/gamification/badges";
import { Avatar, Verified } from "@/components/ui/Avatar";
import { FollowButton } from "@/components/social/FollowButton";
import { PostTile } from "@/components/explore/PostTile";
import { compact } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string }> }) {
  const viewer = await requireUser();
  const { username } = await params;
  const { tab = "posts" } = await searchParams;
  const p = getProfile(viewer.id, username);
  if (!p) notFound();
  const tabs = [
    { key: "posts", label: "Posts", icon: Grid3X3 },
    ...(p.self ? [{ key: "saved", label: "Saved", icon: Bookmark }] : []),
    { key: "decks", label: "Decks", icon: Layers },
    { key: "badges", label: "Badges", icon: Award },
  ];
  const earned = new Set(p.badges);

  return (
    <div className="mx-auto max-w-[935px] pb-16 sm:px-4 sm:pt-8">
      <header className="flex gap-5 px-4 pt-4 sm:gap-16 sm:px-8">
        <div className="shrink-0">
          <Avatar user={p.user} size={88} ring />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="flex items-center gap-1 truncate text-xl">
              {p.user.username} {p.user.isOfficial && <Verified />}
            </h1>
            {p.self ? (
              <Link href="/settings" className="btn btn-secondary btn-sm">
                <Settings className="h-4 w-4" /> Edit profile
              </Link>
            ) : (
              <FollowButton username={p.user.username} initial={p.isFollowing} />
            )}
          </div>
          <ul className="mt-4 hidden gap-8 text-[15px] sm:flex">
            <li>
              <b>{compact(p.counts.posts)}</b> posts
            </li>
            <li>
              <b>{compact(p.counts.followers)}</b> followers
            </li>
            <li>
              <b>{compact(p.counts.following)}</b> following
            </li>
            <li title="Topics at Retained or Mastered — recalled correctly on separate days">
              <b>{p.counts.remembered}</b> topics remembered
            </li>
          </ul>
          <div className="mt-3 text-sm">
            <div className="font-semibold">{p.user.displayName}</div>
            {p.user.school && <div className="text-fg-muted">{p.user.school}</div>}
            {p.user.bio && <p className="mt-1 whitespace-pre-wrap">{p.user.bio}</p>}
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-muted px-2 py-0.5 font-semibold">Level {p.level}</span>
              {p.streak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-semibold">
                  <Flame className="h-3 w-3" /> {p.streak}-day goal streak
                </span>
              )}
            </div>
          </div>
        </div>
      </header>
      <ul className="mt-4 grid grid-cols-4 border-t border-line-soft py-3 text-center text-sm sm:hidden">
        <li>
          <b className="block">{compact(p.counts.posts)}</b>
          <span className="text-fg-muted">posts</span>
        </li>
        <li>
          <b className="block">{compact(p.counts.followers)}</b>
          <span className="text-fg-muted">followers</span>
        </li>
        <li>
          <b className="block">{compact(p.counts.following)}</b>
          <span className="text-fg-muted">following</span>
        </li>
        <li>
          <b className="block">{p.counts.remembered}</b>
          <span className="text-fg-muted">remembered</span>
        </li>
      </ul>

      <nav className="mt-2 flex justify-center gap-10 border-t border-line-soft sm:mt-10">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/profile/${p.user.username}${t.key === "posts" ? "" : `?tab=${t.key}`}`}
            className={clsx("-mt-px flex items-center gap-1.5 border-t py-3 text-xs font-semibold uppercase tracking-wider", tab === t.key ? "border-fg text-fg" : "border-transparent text-fg-muted")}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </Link>
        ))}
      </nav>

      {tab === "posts" &&
        (p.posts.length ? (
          <div className="grid grid-cols-3 gap-[3px]">
            {p.posts.map((post) => (
              <PostTile key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-fg-muted">{p.self ? "Nothing published yet. Upload a lecture or create a post." : "No posts you can see yet."}</p>
        ))}

      {tab === "saved" && p.self &&
        (p.saved.length ? (
          <div className="grid grid-cols-3 gap-[3px]">
            {p.saved.map((post) => (
              <PostTile key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-fg-muted">Save posts to come back to them. Only you can see what you&apos;ve saved.</p>
        ))}

      {tab === "decks" &&
        (p.decks.length ? (
          <div className="grid gap-3 px-4 sm:grid-cols-2 sm:px-0">
            {p.decks.map((d) => (
              <Link key={d.id} href={`/decks/${d.id}`} className="card p-4 transition hover:bg-soft">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{d.title}</span>
                  <span className="shrink-0 text-xs text-fg-muted">
                    {d.items} card{d.items === 1 ? "" : "s"} · {d.visibility}
                  </span>
                </div>
                {d.description && <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{d.description}</p>}
              </Link>
            ))}
          </div>
        ) : (
          <p className="p-10 text-center text-sm text-fg-muted">No decks yet. Use “Add to deck” from a post’s share menu.</p>
        ))}

      {tab === "badges" && (
        <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-4 sm:px-0">
          {BADGES.map((b) => (
            <div key={b.key} className={clsx("rounded-xl border border-line-soft p-3", !earned.has(b.key) && "opacity-40 grayscale")} title={b.description}>
              <div className="text-2xl">{b.emoji}</div>
              <div className="mt-1 text-sm font-semibold">{b.name}</div>
              <div className="text-xs text-fg-muted">{b.description}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
