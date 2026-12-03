import { requireUser } from "@/lib/auth/session";
import { PracticeRunner } from "@/components/study/PracticeRunner";

export const metadata = { title: "Practice exam" };

export default async function PracticePage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  return <PracticeRunner id={id} />;
}
