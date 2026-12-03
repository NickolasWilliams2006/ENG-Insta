import type { PostType } from "./schema";

/** Client-safe shapes passed from server to UI components. */

export interface UserMini {
  id: string;
  username: string;
  displayName: string;
  avatarHue: number;
  isOfficial: boolean;
}

export interface CourseMini {
  id: string;
  name: string;
  code: string;
  color: string;
  emoji: string;
  subject: string;
}

export interface PostView {
  id: string;
  type: PostType;
  title: string;
  caption: string;
  payload: Record<string, unknown>;
  difficulty: number;
  tags: string[];
  status: "draft" | "published" | "archived";
  visibility: "private" | "followers" | "group" | "public";
  origin: "sample" | "ai" | "offline" | "user" | "instructor";
  createdAt: number;
  author: UserMini;
  course: CourseMini;
  topic: { id: string; name: string; slug: string } | null;
  source: {
    documentId: string | null;
    documentTitle: string | null;
    locator: string | null;
    excerpt: string | null;
    verified: boolean;
  } | null;
  uncertaintyNote: string | null;
  counts: { likes: number; comments: number; saves: number; shares: number };
  viewer: {
    liked: boolean;
    saved: boolean;
    isOwner: boolean;
    card: { isDue: boolean; retrievability: number; due: number; reps: number } | null;
    lastAttempt: { correct: boolean; at: number } | null;
  };
}

export type ReasonKind =
  | "review"
  | "forgetting"
  | "weak"
  | "misconception"
  | "exam"
  | "new"
  | "level_up"
  | "social"
  | "explore"
  | "interest";

export interface FeedReason {
  kind: ReasonKind;
  label: string;
}

export type CheckpointVariant = "goal" | "break" | "caught_up" | "welcome";

export type FeedEntry =
  | { kind: "post"; post: PostView; reason: FeedReason | null; score?: number }
  | {
      kind: "checkpoint";
      variant: CheckpointVariant;
      data: Record<string, unknown>;
      id: string;
    };
