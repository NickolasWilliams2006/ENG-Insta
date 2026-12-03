import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getHomeData } from "@/lib/services/home";
import { getTzOffset } from "@/lib/tz";
import { Feed } from "@/components/feed/Feed";
import { Stories } from "@/components/feed/Stories";
import { SideColumn } from "@/components/feed/SideColumn";

export default async function HomePage() {
  const user = await requireUser();
  const home = getHomeData(user, await getTzOffset());
  return (
    <div className="mx-auto flex max-w-[1000px] justify-center gap-16 sm:px-4">
      <div className="w-full max-w-[470px] pb-10 sm:pt-4">
        <Suspense>
          <Feed
            courses={home.courses.map((c) => ({ id: c.id, name: c.name, code: c.code, emoji: c.emoji }))}
            initialDue={home.due}
            showReasons={user.settings.showReasons}
            narration={user.settings.narration}
            header={<Stories due={home.due} exams={home.exams} courses={home.courses} />}
          />
        </Suspense>
      </div>
      <SideColumn
        user={user}
        level={home.level}
        streak={home.streak}
        today={home.today}
        exams={home.exams}
        suggestions={home.suggestions}
      />
    </div>
  );
}
