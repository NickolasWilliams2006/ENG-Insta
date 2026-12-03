import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getHomeData } from "@/lib/services/home";
import { getTzOffset } from "@/lib/tz";
import { Feed } from "@/components/feed/Feed";

export const metadata = { title: "Review" };

/** Due-card review session: the same feed, locked to spaced-repetition reviews. */
export default async function ReviewPage() {
  const user = await requireUser();
  const home = getHomeData(user, await getTzOffset());
  return (
    <div className="mx-auto w-full max-w-[470px] pb-10 sm:pt-4">
      <Suspense>
        <Feed
          courses={home.courses.map((c) => ({ id: c.id, name: c.name, code: c.code, emoji: c.emoji }))}
          initialDue={home.due}
          showReasons={user.settings.showReasons}
          narration={user.settings.narration}
          lockedMode="review"
          header={
            <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3 sm:rounded-t-xl">
              <Link href="/study" className="rounded-full p-1 hover:bg-muted" aria-label="Back to Study">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="font-bold leading-tight">Review session</h1>
                <p className="text-xs text-fg-muted">{home.due ? `${home.due} card${home.due === 1 ? "" : "s"} due — recall before you look.` : "Nothing due right now."}</p>
              </div>
            </div>
          }
        />
      </Suspense>
    </div>
  );
}
