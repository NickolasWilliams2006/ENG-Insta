import clsx from "clsx";
import { BadgeCheck } from "lucide-react";
import { initials } from "@/lib/format";

export interface AvatarUser {
  displayName: string;
  avatarHue: number;
  isOfficial?: boolean;
}

/** Generated gradient avatar (no external images): hue from the profile, initials on top. */
export function Avatar({ user, size = 32, ring, seen, className }: { user: AvatarUser; size?: number; ring?: boolean; seen?: boolean; className?: string }) {
  const h = user.avatarHue;
  const inner = (
    <span
      className="flex select-none items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.38),
        background: user.isOfficial
          ? "linear-gradient(135deg,#f59e0b,#db2777 50%,#7c3aed)"
          : `linear-gradient(135deg, hsl(${h} 80% 62%), hsl(${(h + 40) % 360} 75% 48%))`,
      }}
      aria-hidden
    >
      {user.isOfficial ? "✦" : initials(user.displayName)}
    </span>
  );
  if (!ring) return <span className={clsx("inline-flex shrink-0", className)}>{inner}</span>;
  return (
    <span className={clsx("story-ring inline-flex shrink-0", seen && "seen", className)}>
      <span className="story-inner inline-flex">{inner}</span>
    </span>
  );
}

export function Verified({ className }: { className?: string }) {
  return <BadgeCheck className={clsx("inline h-3.5 w-3.5 fill-brand text-white", className)} aria-label="Official" />;
}
