"use client";

import type { PostView } from "@/lib/posts/view-types";
import type { useAnswer } from "./useAnswer";
import { McqBody, TrueFalseBody, FillBlankBody, NumericBody, FlashcardBody, ChallengeBody } from "./bodies/Questions";
import { ConceptBody, EquationBody, MistakeBody, CarouselBody, DiagramBody, VideoBody } from "./bodies/Teaching";
import { ReelBody } from "./bodies/Reel";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function PostBody({ post, answer, preview, narration }: { post: PostView; answer: ReturnType<typeof useAnswer>; preview?: boolean; narration?: boolean }) {
  const props = { post, payload: post.payload as any, answer, preview };
  switch (post.type) {
    case "mcq":
      return <McqBody {...props} />;
    case "truefalse":
      return <TrueFalseBody {...props} />;
    case "fillblank":
      return <FillBlankBody {...props} />;
    case "numeric":
      return <NumericBody {...props} />;
    case "flashcard":
      return <FlashcardBody {...props} />;
    case "challenge":
      return <ChallengeBody {...props} />;
    case "concept":
      return <ConceptBody {...props} />;
    case "equation":
      return <EquationBody {...props} />;
    case "mistake":
      return <MistakeBody {...props} />;
    case "carousel":
      return <CarouselBody {...props} />;
    case "diagram":
      return <DiagramBody {...props} />;
    case "video":
      return <VideoBody {...props} />;
    case "reel":
      return <ReelBody {...props} narrationDefault={narration} />;
    default:
      return <div className="p-4 text-sm text-fg-muted">Unsupported post type.</div>;
  }
}
