import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { exploreData } from "@/lib/services/search";
import { Explore } from "@/components/explore/Explore";

export const metadata = { title: "Explore" };

export default async function ExplorePage() {
  const user = await requireUser();
  const initial = exploreData(user.id);
  return (
    <Suspense>
      <Explore initial={initial} />
    </Suspense>
  );
}
