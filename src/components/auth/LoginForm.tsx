"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

export function LoginForm({ demoAvailable }: { demoAvailable: boolean }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (id: string, pw: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: id, password: pw }) });
    if (res.ok) {
      window.location.href = "/";
      return;
    }
    const data = await res.json().catch(() => ({}));
    setError(data.error ?? "Couldn't log in");
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          login(identifier, password);
        }}
      >
        <input className="input" placeholder="Username or email" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} aria-label="Username or email" />
        <input className="input" placeholder="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Password" />
        <button className="btn btn-primary w-full" disabled={busy || !identifier || !password}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Log in"}
        </button>
      </form>
      {error && <p className="text-center text-sm text-danger">{error}</p>}
      {demoAvailable && (
        <>
          <div className="flex items-center gap-3 text-xs font-semibold text-fg-subtle">
            <span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" />
          </div>
          <button onClick={() => login("demo", "synapse-demo")} disabled={busy} className="btn btn-secondary w-full">
            Explore the demo account
          </button>
          <p className="text-center text-[11px] text-fg-subtle">Pre-loaded with 18 days of study history, exams, and friends.</p>
        </>
      )}
    </div>
  );
}
