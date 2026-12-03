import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { listMyGroups } from "@/lib/services/social";
import { userCourses } from "@/lib/services/home";
import { CreateGroupButton, JoinGroupForm } from "@/components/social/GroupActions";

export const metadata = { title: "Study groups" };

export default async function GroupsPage() {
  const user = await requireUser();
  const groups = listMyGroups(user.id);
  const courses = userCourses(user.id).map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }));
  return (
    <div className="mx-auto max-w-[640px] px-4 pb-16 pt-4 sm:pt-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Study groups</h1>
          <p className="mt-1 text-sm text-fg-muted">Share posts and decks with a small group instead of everyone.</p>
        </div>
        <CreateGroupButton courses={courses} />
      </div>
      <div className="mt-6 space-y-3">
        {groups.map((g) => (
          <Link key={g.id} href={`/groups/${g.id}`} className="card flex items-center gap-4 p-4 transition hover:bg-soft">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted text-2xl">{g.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{g.name}</span>
              <span className="flex items-center gap-1 text-sm text-fg-muted">
                <Users className="h-3.5 w-3.5" /> {g.members} member{g.members === 1 ? "" : "s"}
                {g.role === "owner" && " · you own this"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-fg-subtle" />
          </Link>
        ))}
        {groups.length === 0 && <p className="text-sm text-fg-muted">You&apos;re not in any groups yet.</p>}
      </div>
      <div className="mt-6">
        <JoinGroupForm />
      </div>
    </div>
  );
}
