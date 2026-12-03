"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  Home,
  Search,
  Clapperboard,
  GraduationCap,
  PlusSquare,
  Heart,
  Sparkles,
  BarChart3,
  Menu,
  Library,
  Users,
  Trophy,
  Settings,
  LogOut,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { ToastProvider } from "@/components/ui/Toast";
import { Logo } from "./Logo";

export interface ShellUser {
  username: string;
  displayName: string;
  avatarHue: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number | "dot";
  match?: (p: string) => boolean;
}

export function AppShell({ user, unread, due, children }: { user: ShellUser; unread: number; due: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  useEffect(() => {
    // Lets server-rendered pages compute "today" in the viewer's timezone.
    document.cookie = `tz=${new Date().getTimezoneOffset()}; path=/; max-age=31536000; samesite=lax`;
  }, []);
  const profileHref = `/profile/${user.username}`;
  const items: NavItem[] = [
    { href: "/", label: "Home", icon: Home, match: (p) => p === "/" },
    { href: "/explore", label: "Search", icon: Search },
    { href: "/reels", label: "Reels", icon: Clapperboard },
    { href: "/study", label: "Study", icon: GraduationCap, badge: due || undefined, match: (p) => p.startsWith("/study") || p.startsWith("/exams") || p.startsWith("/practice") },
    { href: "/upload", label: "Create", icon: PlusSquare, match: (p) => p.startsWith("/upload") || p.startsWith("/drafts") || p.startsWith("/create") },
    { href: "/assistant", label: "Assistant", icon: Sparkles },
    { href: "/notifications", label: "Notifications", icon: Heart, badge: unread ? "dot" : undefined },
    { href: "/progress", label: "Progress", icon: BarChart3 },
  ];
  const moreItems: NavItem[] = [
    { href: "/library", label: "Library", icon: Library },
    { href: "/groups", label: "Groups", icon: Users },
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { href: "/settings", label: "Settings", icon: Settings },
  ];
  const isActive = (it: NavItem) => (it.match ? it.match(pathname) : pathname.startsWith(it.href));

  const logout = async () => {
    await fetch("/api/auth/login", { method: "DELETE" });
    window.location.href = "/login";
  };

  return (
    <ToastProvider>
      {/* Desktop / tablet sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col border-r border-line-soft bg-bg px-3 pb-5 pt-6 md:flex xl:w-[244px]">
        <Link href="/" className="mb-6 flex h-10 items-center px-3" aria-label="Synapse home">
          <Logo className="hidden xl:block" />
          <Logo iconOnly className="xl:hidden" />
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map((it) => (
            <SideLink key={it.href} item={it} active={isActive(it)} />
          ))}
          <Link
            href={profileHref}
            className={clsx("group flex items-center gap-4 rounded-xl p-3 hover:bg-muted", pathname === profileHref && "font-bold")}
          >
            <Avatar user={user} size={26} className={pathname === profileHref ? "outline outline-2 outline-offset-1 outline-fg rounded-full" : ""} />
            <span className="hidden text-[15px] xl:inline">Profile</span>
          </Link>
        </nav>
        <div className="relative">
          {more && (
            <div className="animate-rise absolute bottom-14 left-0 w-60 overflow-hidden rounded-2xl border border-line-soft bg-elev p-2 shadow-xl">
              {moreItems.map((it) => (
                <Link key={it.href} href={it.href} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted">
                  <it.icon className="h-5 w-5" />
                  {it.label}
                </Link>
              ))}
              <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted">
                <LogOut className="h-5 w-5" />
                Log out
              </button>
            </div>
          )}
          <button onClick={() => setMore((m) => !m)} className="flex w-full items-center gap-4 rounded-xl p-3 hover:bg-muted" aria-expanded={more}>
            <Menu className="h-6 w-6" />
            <span className="hidden text-[15px] xl:inline">More</span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-12 items-center justify-between border-b border-line-soft bg-bg/90 px-4 backdrop-blur md:hidden">
        <Link href="/" aria-label="Synapse home">
          <Logo />
        </Link>
        <div className="flex items-center gap-5">
          <Link href="/upload" aria-label="Create">
            <PlusSquare className="h-6 w-6" />
          </Link>
          <Link href="/assistant" aria-label="Assistant">
            <Sparkles className="h-6 w-6" />
          </Link>
          <Link href="/notifications" aria-label="Notifications" className="relative">
            <Heart className="h-6 w-6" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-heart" />}
          </Link>
        </div>
      </header>

      <main className="min-h-dvh pb-16 md:ml-[72px] md:pb-0 xl:ml-[244px]">{children}</main>

      {/* Mobile bottom tabs */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-bg md:hidden">
        <div className="flex h-12 items-center justify-around">
          {[items[0], items[1], items[2], items[3]].map((it) => (
            <Link key={it.href} href={it.href} className="relative p-2" aria-label={it.label}>
              <it.icon className="h-6 w-6" strokeWidth={isActive(it) ? 2.6 : 1.8} />
              {typeof it.badge === "number" && (
                <span className="absolute right-0 top-0.5 min-w-4 rounded-full bg-heart px-1 text-center text-[10px] font-bold leading-4 text-white">{it.badge > 99 ? "99+" : it.badge}</span>
              )}
            </Link>
          ))}
          <Link href={profileHref} className="p-2" aria-label="Profile">
            <Avatar user={user} size={24} className={pathname === profileHref ? "rounded-full outline outline-2 outline-offset-1 outline-fg" : ""} />
          </Link>
        </div>
      </nav>
    </ToastProvider>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link href={item.href} className={clsx("group flex items-center gap-4 rounded-xl p-3 hover:bg-muted", active && "font-bold")} title={item.label}>
      <span className="relative">
        <Icon className="h-6 w-6 transition-transform group-hover:scale-105" strokeWidth={active ? 2.6 : 1.8} />
        {item.badge === "dot" && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-heart" />}
        {typeof item.badge === "number" && (
          <span className="absolute -right-2 -top-1.5 min-w-[18px] rounded-full bg-heart px-1 text-center text-[10px] font-bold leading-[18px] text-white">
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        )}
      </span>
      <span className="hidden text-[15px] xl:inline">{item.label}</span>
    </Link>
  );
}
