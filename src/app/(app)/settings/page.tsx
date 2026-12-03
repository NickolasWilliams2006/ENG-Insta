import { requireUser } from "@/lib/auth/session";
import { SettingsForm } from "@/components/settings/SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-[640px] px-4 pb-24 pt-4 sm:pt-8">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Settings</h1>
      <SettingsForm
        me={{
          username: user.username,
          displayName: user.displayName,
          bio: user.bio,
          school: user.school,
          avatarHue: user.avatarHue,
          isOfficial: user.isOfficial,
          settings: user.settings,
        }}
      />
    </div>
  );
}
