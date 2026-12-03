"use client";

import { createContext, useCallback, useContext, useState } from "react";
import clsx from "clsx";

type ToastKind = "info" | "success" | "error" | "xp";
interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

const Ctx = createContext<(text: string, kind?: ToastKind) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: ToastKind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 5000 : 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={clsx(
              "animate-rise pointer-events-auto max-w-sm rounded-full px-4 py-2 text-sm font-semibold shadow-lg",
              t.kind === "error" && "bg-danger text-white",
              t.kind === "success" && "bg-success text-white",
              t.kind === "xp" && "brand-gradient text-white",
              t.kind === "info" && "bg-fg text-bg",
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
