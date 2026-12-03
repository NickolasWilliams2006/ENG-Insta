"use client";

import { useEffect } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/client/api";

export function ScrollToSection({ locator }: { locator?: string }) {
  useEffect(() => {
    if (!locator) return;
    const el = document.querySelector(`[data-locator="${CSS.escape(locator)}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [locator]);
  return null;
}

export function DeleteDocument({ id }: { id: string }) {
  return (
    <button
      onClick={async () => {
        if (!confirm("Delete this document and its file? Posts made from it stay, but lose the link to the source.")) return;
        await api(`/api/documents/${id}`, undefined, "DELETE");
        window.location.href = "/upload";
      }}
      className="btn btn-secondary btn-sm text-danger"
    >
      <Trash2 className="h-4 w-4" /> Delete
    </button>
  );
}
