import Link from "next/link";
import clsx from "clsx";
import { Flame, Info } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { leaderboard } from "@/lib/services/social";
import { Avatar, Verified } from "@/components/ui/Avatar";

export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const user = await requireUser();
  const { scope: raw } = await searchParams;
  const scope = raw === "global" ? "global" : "friends";
  const rows = leaderboard(user.id, scope);
  return (
    <div className="mx-auto max-w-[600px] px-4 pb-16 pt-4 sm:pt-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Leaderboard</h1>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-fg-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        Last 7 days. XP comes from correct recall, due reviews, retention milestones and daily goals — not from time spent scrolling.
      </p>
      <div className="mt-4 flex gap-2">
        <Link href="/leaderboard" data-active={scope === "friends"} className="chip">
          People you follow
        </Link>
        <Link href="/leaderboard?scope=global" data-active={scope === "global"} className="chip">
          Everyone
        </Link>
      </div>
      <ol className="card mt-4 divide-y divide-line-soft">
        {rows.map((r) => (
          <li key={r.id} className={clsx("flex items-center gap-3 px-4 py-3", r.me && "bg-brand-soft/50")}>
            <span className={clsx("w-6 text-center text-sm font-bold tabular-nums", r.rank <= 3 ? "text-fg" : "text-fg-muted")}>{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</span>
            <Avatar user={r} size={38} />
            <Link href={`/profile/${r.username}`} className="min-w-0 flex-1">
              <span className="flex items-center gap-1 truncate text-sm font-semibold">
                {r.username} {r.isOfficial && <Verified />} {r.me && <span className="text-xs font-normal text-fg-muted">(you)</span>}
              </span>
              <span className="flex items-center gap-2 text-xs text-fg-muted">
                {r.remembered} topic{r.remembered === 1 ? "" : "s"} remembered
                {r.streak > 0 && (
                  <span className="inline-flex items-center gap-0.5">
                    <Flame className="h-3 w-3" /> {r.streak}
                  </span>
                )}
              </span>
            </Link>
            <span className="text-sm font-bold tabular-nums">{r.weeklyXp.toLocaleString("en-US")} XP</span>
          </li>
        ))}
        {rows.length === 0 && <li className="p-6 text-center text-sm text-fg-muted">No activity this week yet.</li>}
      </ol>
    </div>
  );
}
