"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";

type Theme = "light" | "dark" | "system";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    try {
      const t = localStorage.getItem("synapse-theme");
      if (t === "light" || t === "dark") setTheme(t);
    } catch {}
  }, []);
  const apply = (t: Theme) => {
    setTheme(t);
    try {
      if (t === "system") {
        localStorage.removeItem("synapse-theme");
        delete document.documentElement.dataset.theme;
      } else {
        localStorage.setItem("synapse-theme", t);
        document.documentElement.dataset.theme = t;
      }
    } catch {}
  };
  const opts: { t: Theme; icon: React.ReactNode; label: string }[] = [
    { t: "light", icon: <Sun className="h-4 w-4" />, label: "Light" },
    { t: "dark", icon: <Moon className="h-4 w-4" />, label: "Dark" },
    { t: "system", icon: <Monitor className="h-4 w-4" />, label: "System" },
  ];
  return (
    <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label="Theme">
      {opts.map((o) => (
        <button
          key={o.t}
          role="radio"
          aria-checked={theme === o.t}
          onClick={() => apply(o.t)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${theme === o.t ? "bg-bg shadow-sm" : "text-fg-muted"}`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
