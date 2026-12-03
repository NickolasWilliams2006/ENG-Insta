"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, LogOut, Trash2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Avatar } from "@/components/ui/Avatar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { UserSettings } from "@/lib/db/schema";

interface Me {
  username: string;
  displayName: string;
  bio: string;
  school: string;
  avatarHue: number;
  isOfficial: boolean;
  settings: UserSettings;
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-fg-muted">{hint}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-10 rounded-full bg-muted transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="mb-2 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function SettingsForm({ me }: { me: Me }) {
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState({ displayName: me.displayName, bio: me.bio, school: me.school, avatarHue: me.avatarHue });
  const [settings, setSettings] = useState<UserSettings>(me.settings);
  const [saving, setSaving] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const dirty = JSON.stringify(profile) !== JSON.stringify({ displayName: me.displayName, bio: me.bio, school: me.school, avatarHue: me.avatarHue }) || JSON.stringify(settings) !== JSON.stringify(me.settings);

  const set = <K extends keyof UserSettings>(k: K, v: UserSettings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await api("/api/me", { ...profile, settings }, "PATCH");
      toast("Settings saved", "success");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" }).catch(() => {});
    window.location.href = "/login";
  };

  const deleteAccount = async () => {
    if (!confirm("Permanently delete your account, posts, uploaded documents and progress? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await api("/api/me", { password }, "DELETE");
      window.location.href = "/signup";
    } catch (e) {
      toast((e as Error).message, "error");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Section title="Profile">
        <div className="flex items-center gap-4 py-2">
          <Avatar user={{ ...me, ...profile }} size={56} />
          <label className="flex-1">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Avatar color</span>
            <input type="range" min={0} max={359} value={profile.avatarHue} onChange={(e) => setProfile({ ...profile, avatarHue: Number(e.target.value) })} className="w-full accent-[var(--brand)]" />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Name</span>
            <input value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} maxLength={60} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">School</span>
            <input value={profile.school} onChange={(e) => setProfile({ ...profile, school: e.target.value })} maxLength={80} className="input" />
          </label>
        </div>
        <label className="mt-3 block">
          <span className="mb-1 block text-xs font-semibold text-fg-muted">Bio</span>
          <textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} maxLength={300} rows={2} className="input resize-y" />
        </label>
        <p className="mt-2 text-xs text-fg-subtle">Username: @{me.username}</p>
      </Section>

      <Section title="Study goals & healthy use">
        <div className="grid gap-4 py-2 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Daily goal (answers)</span>
            <input type="number" min={5} max={200} value={settings.dailyGoal} onChange={(e) => set("dailyGoal", Math.max(5, Math.min(200, Number(e.target.value) || 5)))} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Focus session (min)</span>
            <input type="number" min={5} max={120} value={settings.sessionMinutes} onChange={(e) => set("sessionMinutes", Math.max(5, Math.min(120, Number(e.target.value) || 5)))} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-fg-muted">Break length (min)</span>
            <input type="number" min={1} max={30} value={settings.breakMinutes} onChange={(e) => set("breakMinutes", Math.max(1, Math.min(30, Number(e.target.value) || 1)))} className="input" />
          </label>
        </div>
        <div className="divide-y divide-line-soft">
          <Toggle checked={settings.breakReminders} onChange={(v) => set("breakReminders", v)} label="Break reminders" hint="The feed pauses after each focus session and suggests a break." />
          <Toggle checked={settings.showReasons} onChange={(v) => set("showReasons", v)} label="Show why I'm seeing each post" hint="e.g. “Due for review — you'll likely forget this soon”." />
          <Toggle checked={settings.narration} onChange={(v) => set("narration", v)} label="Narrate reels by default" hint="Uses your browser's built-in speech; nothing is sent anywhere." />
        </div>
      </Section>

      <Section title="Privacy">
        <label className="block py-2">
          <span className="mb-1 block text-sm font-medium">Default visibility for posts you publish</span>
          <select value={settings.defaultVisibility} onChange={(e) => set("defaultVisibility", e.target.value as UserSettings["defaultVisibility"])} className="input max-w-xs">
            <option value="private">Only me</option>
            <option value="followers">Followers</option>
            <option value="public">Public</option>
          </select>
        </label>
        <p className="text-xs text-fg-muted">Uploaded documents are always private. Generated posts stay as drafts until you review and publish them, and instructor-provided material can never be published publicly.</p>
      </Section>

      <Section title="Appearance">
        <div className="py-2">
          <ThemeToggle />
        </div>
      </Section>

      {dirty ? (
        <div className="sticky bottom-20 z-20 flex items-center justify-between gap-3 rounded-2xl border border-line bg-elev p-3 pl-4 shadow-[var(--shadow)] md:bottom-4">
          <span className="text-sm font-medium">You have unsaved changes</span>
          <button onClick={save} disabled={saving} className="btn btn-primary btn-sm">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      ) : (
        <p className="text-right text-xs text-fg-subtle">All changes saved</p>
      )}

      <Section title="Your data">
        <div className="flex flex-wrap gap-2 py-2">
          <a href="/api/me/export" className="btn btn-secondary btn-sm">
            <Download className="h-4 w-4" /> Export my data (JSON)
          </a>
          <button onClick={logout} className="btn btn-secondary btn-sm">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-danger">Delete account</summary>
          <div className="mt-3 space-y-2">
            <p className="text-sm text-fg-muted">Deletes your account, posts, uploaded files, progress and messages. Type your password to confirm.</p>
            <div className="flex gap-2">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" className="input max-w-xs" />
              <button onClick={deleteAccount} disabled={!password || deleting} className="btn btn-sm bg-danger text-white">
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
              </button>
            </div>
          </div>
        </details>
      </Section>
    </div>
  );
}
