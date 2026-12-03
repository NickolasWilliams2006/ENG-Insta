import type { PostView, FeedReason } from "@/lib/posts/view-types";

export interface AnswerResult {
  correct: boolean;
  score: number;
  feedback?: string;
  xp: number;
  xpReasons: string[];
  nextReviewIn: string;
  nextReviewAt: number;
  retrievabilityBefore: number | null;
  masteryLevel: string | null;
  levelUp: string | null;
  newBadges: string[];
  goal: { answered: number; goal: number; justMet: boolean; streak: number } | null;
  overconfident: boolean;
}

export type Confidence = "knew" | "somewhat" | "guessed" | "unknown";

export interface AnswerBody {
  selected?: number;
  boolean?: boolean;
  text?: string;
  selfRating?: "again" | "hard" | "good" | "easy";
  selfCorrect?: boolean;
  dontKnow?: boolean;
  confidence?: Confidence | null;
  hintsUsed?: number;
}

export interface BodyProps<P> {
  post: PostView;
  payload: P;
  answer: ReturnType<typeof import("./useAnswer").useAnswer>;
  preview?: boolean; // drafts / composer: interactive but not recorded
}

export type { PostView, FeedReason };
