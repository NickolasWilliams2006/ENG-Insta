import Link from "next/link";
import { Flame } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { FollowButton } from "@/components/social/FollowButton";
import { countdown } from "@/lib/format";

interface Props {
  user: { username: string; displayName: string; avatarHue: number };
  level: { level: number; progress: number };
  streak: number;
  today: { answered: number; correct: number; goal: number };
  exams: { id: string; name: string; daysUntil: number; course?: { emoji: string } }[];
  suggestions: { id: string; username: string; displayName: string; avatarHue: number; isOfficial: boolean; school: string }[];
}

/** Desktop right rail: profile, today's goal ring, upcoming exams, classmates to follow. */
export function SideColumn({ user, level, streak, today, exams, suggestions }: Props) {
  const ratio = Math.min(1, today.answered / Math.max(1, today.goal));
  const R = 22;
  const C = 2 * Math.PI * R;
  return (
    <aside className="sticky top-8 hidden w-[320px] shrink-0 space-y-6 pt-8 xl:block">
      <div className="flex items-center gap-3">
        <Link href={`/profile/${user.username}`}>
          <Avatar user={user} size={44} />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <Link href={`/profile/${user.username}`} className="block truncate text-sm font-semibold">
            {user.username}
          </Link>
          <div className="truncate text-sm text-fg-muted">
            Level {level.level} · {Math.round(level.progress * 100)}% to next
          </div>
        </div>
        <Link href="/settings" className="text-xs font-semibold text-link">
          Settings
        </Link>
      </div>

      <Link href="/progress" className="card flex items-center gap-4 p-4 hover:bg-soft">
        <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90" aria-hidden>
          <circle cx="28" cy="28" r={R} fill="none" stroke="var(--bg-muted)" strokeWidth="6" />
          <circle cx="28" cy="28" r={R} fill="none" stroke="var(--brand)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - ratio)} />
        </svg>
        <div className="flex-1">
          <div className="text-sm font-bold">
            Today: {today.answered}/{today.goal}
          </div>
          <div className="text-xs text-fg-muted">{ratio >= 1 ? "Goal met — great place to stop" : `${today.goal - today.answered} more to hit your goal`}</div>
        </div>
        <div className="flex items-center gap-1 text-sm font-bold text-warning">
          <Flame className="h-4 w-4" /> {streak}
        </div>
      </Link>

      {exams.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-fg-muted">Upcoming exams</span>
            <Link href="/study" className="text-xs font-semibold">
              See all
            </Link>
          </div>
          <div className="space-y-2">
            {exams.slice(0, 3).map((e) => (
              <Link key={e.id} href={`/exams/${e.id}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-soft">
                <span className="text-xl">{e.course?.emoji ?? "📝"}</span>
                <span className="flex-1 truncate text-sm font-semibold">{e.name}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold">{countdown(Date.now() + e.daysUntil * 86_400_000).label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {suggestions.length > 0 && (
        <section>
          <div className="mb-2 text-sm font-semibold text-fg-muted">Classmates you might know</div>
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <Link href={`/profile/${s.username}`}>
                  <Avatar user={s} size={36} />
                </Link>
                <div className="min-w-0 flex-1 leading-tight">
                  <Link href={`/profile/${s.username}`} className="block truncate text-sm font-semibold">
                    {s.username}
                  </Link>
                  <div className="truncate text-xs text-fg-muted">{s.school || s.displayName}</div>
                </div>
                <FollowButton username={s.username} initial={false} compact />
              </div>
            ))}
          </div>
        </section>
      )}
      <p className="text-[11px] leading-relaxed text-fg-subtle">
        Synapse rewards remembering, not scrolling. XP comes from recall and spaced reviews — never from time spent.
      </p>
    </aside>
  );
}
