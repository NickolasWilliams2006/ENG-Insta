"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

export function SignupForm() {
  const [f, setF] = useState({ email: "", displayName: "", username: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      window.location.href = data.next ?? "/onboarding";
      return;
    }
    setError(data.error ?? "Couldn't create the account");
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <input className="input" placeholder="Email" type="email" autoComplete="email" value={f.email} onChange={set("email")} aria-label="Email" required />
      <input className="input" placeholder="Full name" autoComplete="name" value={f.displayName} onChange={set("displayName")} aria-label="Full name" required />
      <input
        className="input"
        placeholder="Username"
        autoComplete="username"
        value={f.username}
        onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "") })}
        aria-label="Username"
        required
      />
      <input className="input" placeholder="Password (8+ characters)" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} aria-label="Password" minLength={8} required />
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign up"}
      </button>
      {error && <p className="text-center text-sm text-danger">{error}</p>}
    </form>
  );
}
