"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Award, FileStack, TrendingUp } from "lucide-react";
import { api } from "@/lib/client/api";
import { timeAgo } from "@/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { FollowButton } from "./FollowButton";
import type { NotificationView } from "@/lib/services/notifications";

const SYSTEM_ICON: Record<string, React.ElementType> = { badge: Award, generation: FileStack, mastery: TrendingUp };

function bucket(ts: number) {
  const days = (Date.now() - ts) / 86_400_000;
  return days < 1 ? "Today" : days < 7 ? "This week" : "Earlier";
}

/** Notification feed. Opening the page marks everything as read. */
export function NotificationList({ items }: { items: NotificationView[] }) {
  const router = useRouter();
  const hasUnread = items.some((n) => !n.read);
  useEffect(() => {
    if (!hasUnread) return;
    api("/api/notifications/read", {})
      .then(() => router.refresh())
      .catch(() => {});
  }, [hasUnread, router]);

  if (!items.length) return <p className="p-10 text-center text-sm text-fg-muted">No notifications yet.</p>;

  const groups: { label: string; items: NotificationView[] }[] = [];
  for (const n of items) {
    const label = bucket(n.createdAt);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(n);
    else groups.push({ label, items: [n] });
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.label}>
          <h2 className="mb-2 px-4 text-sm font-bold">{g.label}</h2>
          <ul>
            {g.items.map((n) => {
              const Icon = SYSTEM_ICON[n.kind];
              const body = (
                <>
                  {n.actor ? (
                    <Avatar user={n.actor} size={44} />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted">{Icon ? <Icon className="h-5 w-5" /> : null}</span>
                  )}
                  <p className="min-w-0 flex-1 text-sm leading-snug">
                    {n.actor && <b>{n.actor.username} </b>}
                    {n.text}
                    {n.postTitle && n.kind !== "generation" && <span className="text-fg-muted"> · {n.postTitle}</span>}{" "}
                    <span className="whitespace-nowrap text-fg-subtle">{timeAgo(n.createdAt)}</span>
                  </p>
                </>
              );
              return (
                <li key={n.id} className={clsx("flex items-center gap-3 px-4 py-2.5", !n.read && "bg-brand-soft/40")}>
                  {n.href ? (
                    <Link href={n.href} className="flex min-w-0 flex-1 items-center gap-3">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
                  )}
                  {n.kind === "follow" && n.actor && <FollowButton username={n.actor.username} initial={!!n.following} compact />}
                  {n.kind === "challenge" && n.href && (
                    <Link href={n.href} className="btn btn-primary btn-sm shrink-0">
                      Answer
                    </Link>
                  )}
                  {n.kind === "generation" && n.href && (
                    <Link href={n.href} className="btn btn-secondary btn-sm shrink-0">
                      Review
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
