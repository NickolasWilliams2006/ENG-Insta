"use client";

import { useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";

export function FollowButton({ username, initial, compact }: { username: string; initial: boolean; compact?: boolean }) {
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const toggle = async () => {
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      await api(`/api/users/${username}/follow`, { on: next });
    } catch (e) {
      setFollowing(!next);
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  if (compact) {
    return (
      <button disabled={busy} onClick={toggle} className={clsx("text-xs font-bold", following ? "text-fg-muted" : "text-link")}>
        {following ? "Following" : "Follow"}
      </button>
    );
  }
  return (
    <button disabled={busy} onClick={toggle} className={clsx("btn btn-sm", following ? "btn-secondary" : "btn-primary")}>
      {following ? "Following" : "Follow"}
    </button>
  );
}
