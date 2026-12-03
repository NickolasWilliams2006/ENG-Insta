"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";

/** Bottom sheet on mobile, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={title}>
      <button className="absolute inset-0 bg-black/60" onClick={onClose} aria-label="Close" />
      <div
        className={clsx(
          "animate-rise relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-elev shadow-2xl sm:rounded-2xl",
          wide ? "sm:max-w-2xl" : "sm:max-w-md",
        )}
      >
        <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
          <div className="mx-auto h-1 w-10 rounded-full bg-muted sm:hidden" />
          {title && <h2 className="absolute left-1/2 -translate-x-1/2 text-[15px] font-bold sm:static sm:translate-x-0">{title}</h2>}
          <button onClick={onClose} className="btn-ghost absolute right-2 rounded-full p-1.5 sm:static" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="safe-bottom overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
