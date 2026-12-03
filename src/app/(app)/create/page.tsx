import { requireUser } from "@/lib/auth/session";
import { coursesWithTopics } from "@/lib/services/study";
import { listMyGroups } from "@/lib/services/social";
import { Composer } from "@/components/create/Composer";

export const metadata = { title: "Create a post" };

export default async function CreatePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-16 pt-4 sm:pt-8">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Create a post</h1>
      <Composer
        courses={coursesWithTopics(user.id)}
        groups={listMyGroups(user.id).map((g) => ({ id: g.id, name: g.name, emoji: g.emoji }))}
        defaultVisibility={user.settings.defaultVisibility}
        me={{ id: user.id, username: user.username, displayName: user.displayName, avatarHue: user.avatarHue, isOfficial: user.isOfficial }}
      />
    </div>
  );
}
