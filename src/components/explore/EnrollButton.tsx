"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";

/** Join / leave a course. Joining adds its posts to your feed and its topics to your progress. */
export function EnrollButton({ courseId, enrolled: initial, className }: { courseId: string; enrolled: boolean; className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [enrolled, setEnrolled] = useState(initial);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    setBusy(true);
    try {
      await api(`/api/courses/${courseId}/enroll`, { on: !enrolled });
      setEnrolled(!enrolled);
      toast(enrolled ? "Left course" : "Joined — its posts will show up in your feed", "success");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button onClick={toggle} disabled={busy} className={clsx("btn btn-sm", enrolled ? "btn-secondary" : "btn-primary", className)}>
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {enrolled ? "Enrolled" : "Join"}
    </button>
  );
}
