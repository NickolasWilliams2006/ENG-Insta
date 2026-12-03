import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Layers } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getGroup } from "@/lib/services/social";
import { Avatar } from "@/components/ui/Avatar";
import { PostCard } from "@/components/post/PostCard";
import { InviteCode, LeaveGroupButton } from "@/components/social/GroupActions";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const g = getGroup(user.id, id);
  if (!g) notFound();
  return (
    <div className="mx-auto flex max-w-[1000px] justify-center gap-10 pb-16 sm:px-4 sm:pt-8">
      <div className="w-full max-w-[470px]">
        <div className="px-4 pt-4 sm:px-0 sm:pt-0">
          <Link href="/groups" className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-fg">
            <ArrowLeft className="h-4 w-4" /> Groups
          </Link>
          <header className="mt-3 flex items-start gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-muted text-3xl">{g.group.emoji}</span>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-extrabold tracking-tight">{g.group.name}</h1>
              {g.group.description && <p className="text-sm text-fg-muted">{g.group.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                Invite code <InviteCode code={g.group.inviteCode} />
              </div>
            </div>
          </header>
        </div>

        <section className="mt-6 lg:hidden">
          <h2 className="mb-2 px-4 text-sm font-semibold sm:px-0">Members · this week</h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 sm:px-0">
            {g.members.map((m) => (
              <Link key={m.id} href={`/profile/${m.username}`} className="flex w-16 shrink-0 flex-col items-center gap-1 text-center">
                <Avatar user={m} size={52} />
                <span className="w-full truncate text-[11px]">{m.username}</span>
                <span className="text-[10px] text-fg-muted">{m.weeklyXp} XP</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-6 space-y-4 sm:space-y-6">
          <h2 className="px-4 text-sm font-semibold sm:px-0">Shared with the group</h2>
          {g.posts.length ? (
            g.posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <p className="px-4 text-sm text-fg-muted sm:px-0">Nothing shared yet. When you publish drafts or share a post, pick “Study group”.</p>
          )}
        </section>
      </div>

      <aside className="sticky top-8 hidden w-[300px] shrink-0 space-y-6 self-start lg:block">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Members · XP this week</h2>
          <ol className="space-y-2.5">
            {g.members.map((m, i) => (
              <li key={m.id} className="flex items-center gap-2.5 text-sm">
                <span className="w-4 text-right text-xs tabular-nums text-fg-muted">{i + 1}</span>
                <Avatar user={m} size={30} />
                <Link href={`/profile/${m.username}`} className="min-w-0 flex-1 truncate hover:underline">
                  {m.username} {m.role === "owner" && <span className="text-xs text-fg-subtle">· owner</span>}
                </Link>
                <span className="text-xs font-semibold tabular-nums">{m.weeklyXp}</span>
              </li>
            ))}
          </ol>
        </section>
        {g.decks.length > 0 && (
          <section className="card p-4">
            <h2 className="mb-2 text-sm font-semibold">Group decks</h2>
            <ul className="space-y-1.5">
              {g.decks.map((d) => (
                <li key={d.id}>
                  <Link href={`/decks/${d.id}`} className="flex items-center gap-2 text-sm hover:underline">
                    <Layers className="h-4 w-4 text-fg-muted" /> {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <LeaveGroupButton groupId={g.group.id} owner={g.role === "owner"} />
      </aside>
      <div className="fixed bottom-20 right-4 lg:hidden">
        <LeaveGroupButton groupId={g.group.id} owner={g.role === "owner"} />
      </div>
    </div>
  );
}
