import { BADGES } from "@/lib/gamification/badges";
import { LEVEL_LABELS } from "@/lib/learning/mastery";

export const BADGE_LABELS: Record<string, string> = Object.fromEntries(BADGES.map((b) => [b.key, `${b.emoji} ${b.name}`]));
export const LEVEL_NAMES: Record<string, string> = LEVEL_LABELS;

export const CONFIDENCE_OPTIONS = [
  { value: "knew", label: "I knew this", emoji: "💪" },
  { value: "somewhat", label: "Somewhat sure", emoji: "🤔" },
  { value: "guessed", label: "Guessed", emoji: "🎲" },
  { value: "unknown", label: "Didn't know", emoji: "🙈" },
] as const;
