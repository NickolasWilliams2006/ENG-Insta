import { requireUser } from "@/lib/auth/session";
import { reelsData } from "@/lib/services/search";
import { ReelsViewer } from "@/components/reels/ReelsViewer";

export const metadata = { title: "Reels" };

export default async function ReelsPage() {
  const user = await requireUser();
  return <ReelsViewer reels={reelsData(user.id)} narration={user.settings.narration} />;
}
