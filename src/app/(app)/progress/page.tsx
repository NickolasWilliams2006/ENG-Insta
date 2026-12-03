import { requireUser } from "@/lib/auth/session";
import { getProgress } from "@/lib/services/progress";
import { BADGES } from "@/lib/gamification/badges";
import { getTzOffset } from "@/lib/tz";
import { Dashboard } from "@/components/progress/Dashboard";

export const metadata = { title: "Progress" };

export default async function ProgressPage() {
  const user = await requireUser();
  const progress = getProgress(user, await getTzOffset());
  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-16 pt-4 sm:pt-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Progress</h1>
      <p className="mb-6 mt-1 text-sm text-fg-muted">Measured by what you remember — not by how long you scrolled.</p>
      <Dashboard p={progress} badges={BADGES} />
    </div>
  );
}
