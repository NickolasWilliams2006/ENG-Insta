import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";
import { recordAttempt } from "@/lib/services/learning";
import { notify } from "@/lib/services/gamify";
import {
  gradeChallenge,
  gradeFillBlank,
  gradeMcq,
  gradeNumeric,
  gradeTrueFalse,
  type GradeResult,
} from "@/lib/posts/grading";
import type {
  ChallengePayload,
  FillBlankPayload,
  McqPayload,
  NumericPayload,
  TrueFalsePayload,
  ConceptPayload,
} from "@/lib/posts/schema";

const body = z.object({
  selected: z.number().int().min(0).max(10).optional(), // mcq / challenge option / concept quick-check
  boolean: z.boolean().optional(), // true/false
  text: z.string().max(500).optional(), // fill-in / numeric
  selfRating: z.enum(["again", "hard", "good", "easy"]).optional(), // flashcards & self-checked items
  selfCorrect: z.boolean().optional(), // free-response challenge self-check
  dontKnow: z.boolean().optional(), // "I don't know — show me" (counts as a miss, reveals the answer)
  confidence: z.enum(["knew", "somewhat", "guessed", "unknown"]).nullable().default(null),
  hintsUsed: z.number().int().min(0).max(10).default(0),
  timeMs: z.number().int().min(0).max(3_600_000).optional(),
  context: z.enum(["feed", "review", "challenge"]).default("feed"),
  challengeId: z.string().optional(),
  tzOffset: z.number().int().min(-900).max(900).default(0),
});

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const post = loadViewablePost(id, user.id);
  const input = await parseBody(req, body);
  const p = post.payload;
  let grade: GradeResult;
  let selfRating = input.selfRating;

  if (input.dontKnow && post.type !== "flashcard" && post.type !== "equation") {
    grade = { correct: false, score: 0 };
  } else switch (post.type) {
    case "mcq":
      if (input.selected === undefined) throw new ApiError(400, "Pick an option");
      grade = gradeMcq(p as McqPayload, input.selected);
      break;
    case "truefalse":
      if (input.boolean === undefined) throw new ApiError(400, "Answer true or false");
      grade = gradeTrueFalse(p as TrueFalsePayload, input.boolean);
      break;
    case "fillblank":
      grade = gradeFillBlank(p as FillBlankPayload, input.text ?? "");
      break;
    case "numeric":
      grade = gradeNumeric(p as NumericPayload, input.text ?? "");
      break;
    case "challenge":
      grade = gradeChallenge(p as ChallengePayload, input.selected ?? null, input.selfCorrect);
      break;
    case "flashcard":
    case "equation": // "test yourself" recall on equation posts
      if (!selfRating) throw new ApiError(400, "Rate your recall");
      grade = { correct: selfRating !== "again", score: selfRating === "again" ? 0 : selfRating === "hard" ? 0.6 : 1 };
      break;
    case "concept": {
      const check = (p as ConceptPayload).check;
      if (!check || input.selected === undefined) throw new ApiError(400, "This post has no quick check");
      grade = gradeMcq(check, input.selected);
      break;
    }
    default:
      throw new ApiError(400, "This post type isn't answerable");
  }
  if (post.type !== "flashcard" && post.type !== "equation") selfRating = undefined;

  const result = recordAttempt({
    userId: user.id,
    post,
    correct: grade.correct,
    score: grade.score,
    confidence: input.dontKnow ? "unknown" : input.confidence,
    selfRating,
    hintsUsed: input.hintsUsed,
    response: { selected: input.selected, boolean: input.boolean, text: input.text, selfCorrect: input.selfCorrect },
    timeMs: input.timeMs,
    context: input.context,
    tzOffset: input.tzOffset,
  });

  // Friend challenges: record the result and tell the challenger.
  if (input.challengeId) {
    const ch = db
      .select()
      .from(schema.challenges)
      .where(and(eq(schema.challenges.id, input.challengeId), eq(schema.challenges.toUserId, user.id)))
      .get();
    if (ch && ch.status === "pending" && ch.postId === post.id) {
      db.update(schema.challenges)
        .set({ status: "answered", toCorrect: grade.correct, answeredAt: Date.now() })
        .where(eq(schema.challenges.id, ch.id))
        .run();
      notify(ch.fromUserId, "challenge_result", { actorId: user.id, postId: post.id, data: { correct: grade.correct } });
    }
  }
  return { ...grade, ...result };
});
