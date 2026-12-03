import { z } from "zod";

/**
 * Canonical educational post model.
 *
 * Every post in the feed has a `type` and a type-specific `payload`.
 * These schemas are the single source of truth used for:
 *  - validating user edits in the draft review screen
 *  - validating AI / offline generated content before it is stored
 *  - typing the seed (sample) content
 *
 * Text fields support Markdown with inline LaTeX ($...$) and display LaTeX ($$...$$).
 */

export const POST_TYPES = [
  "concept",
  "equation",
  "mcq",
  "truefalse",
  "fillblank",
  "numeric",
  "flashcard",
  "mistake",
  "carousel",
  "reel",
  "diagram",
  "challenge",
  "video",
] as const;
export type PostType = (typeof POST_TYPES)[number];

/** Post types the learner actively answers (they get spaced-repetition cards). */
export const QUESTION_TYPES: PostType[] = [
  "mcq",
  "truefalse",
  "fillblank",
  "numeric",
  "flashcard",
  "challenge",
];
/** Post types that primarily teach (seen/understood signals, no SRS card unless self-tested). */
export const TEACHING_TYPES: PostType[] = [
  "concept",
  "equation",
  "mistake",
  "carousel",
  "reel",
  "diagram",
  "video",
];

export const POST_TYPE_LABELS: Record<PostType, string> = {
  concept: "Concept",
  equation: "Equation",
  mcq: "Multiple choice",
  truefalse: "True or false",
  fillblank: "Fill in the blank",
  numeric: "Calculation",
  flashcard: "Flashcard",
  mistake: "Common mistake",
  carousel: "Mini-lesson",
  reel: "Reel",
  diagram: "Visual",
  challenge: "Concept challenge",
  video: "Video",
};

const md = z.string().min(1);

export const quickCheckSchema = z.object({
  question: md,
  options: z.array(md).min(2).max(5),
  correctIndex: z.number().int().min(0),
  explanation: md,
});

export const conceptPayload = z.object({
  headline: md, // one-line takeaway shown big on the card
  points: z.array(md).min(1).max(5), // short key points rendered on the card
  explanation: md, // longer explanation (caption-level detail)
  example: z.string().optional(),
  realWorld: z.string().optional(),
  check: quickCheckSchema.optional(), // optional one-tap active-recall check
});

export const equationPayload = z.object({
  name: md,
  latex: md, // display LaTeX without $$ delimiters
  variables: z
    .array(
      z.object({
        symbol: md, // LaTeX without delimiters
        meaning: md,
        units: z.string().optional(),
      }),
    )
    .min(1),
  explanation: md,
  whenToUse: z.string().optional(),
  pitfalls: z.string().optional(),
});

export const mcqPayload = z
  .object({
    question: md,
    options: z.array(md).min(2).max(6),
    correctIndex: z.number().int().min(0),
    explanation: md,
    optionExplanations: z.array(z.string()).optional(),
    hint: z.string().optional(),
  })
  .refine((p) => p.correctIndex < p.options.length, {
    message: "correctIndex out of range",
  });

export const trueFalsePayload = z.object({
  statement: md,
  answer: z.boolean(),
  explanation: md,
});

export const BLANK = "____";
export const fillBlankPayload = z
  .object({
    text: md, // must contain exactly one "____"
    answers: z.array(md).min(1), // accepted answers (case-insensitive, lightly fuzzy)
    explanation: md,
    hint: z.string().optional(),
  })
  .refine((p) => p.text.split(BLANK).length === 2, {
    message: 'text must contain exactly one "____" blank',
  });

export const numericPayload = z.object({
  question: md,
  answer: z.number(),
  tolerance: z.number().positive().max(0.5).optional(), // relative tolerance, default 0.02
  units: z.string().optional(),
  steps: z.array(md).min(1), // step-by-step worked solution
  commonMistakes: z
    .array(z.object({ answer: z.number(), explanation: md }))
    .optional(),
  hint: z.string().optional(),
});

export const flashcardPayload = z.object({
  front: md,
  back: md,
  hint: z.string().optional(),
});

export const mistakePayload = z.object({
  wrong: md, // the misconception / incorrect approach
  right: md, // the correct idea
  why: md, // why people get it wrong and how to avoid it
  tip: z.string().optional(),
});

export const carouselPayload = z.object({
  slides: z
    .array(z.object({ title: md, body: md }))
    .min(2)
    .max(10),
});

export const reelPayload = z.object({
  scenes: z
    .array(
      z.object({
        text: md,
        latex: z.string().optional(),
        emoji: z.string().optional(),
        seconds: z.number().min(1.5).max(12).optional(),
      }),
    )
    .min(2)
    .max(12),
  summary: z.string().optional(),
});

export const diagramPayload = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("plot"),
    expressions: z
      .array(
        z.object({
          expr: md, // mathjs expression in x, e.g. "x^2" or "sin(x)"
          label: z.string().optional(),
        }),
      )
      .min(1)
      .max(4),
    xMin: z.number(),
    xMax: z.number(),
    yMin: z.number().optional(),
    yMax: z.number().optional(),
    points: z
      .array(z.object({ x: z.number(), y: z.number(), label: z.string().optional() }))
      .optional(),
    explanation: md,
  }),
  z.object({
    kind: z.literal("flow"),
    steps: z
      .array(z.object({ title: md, detail: z.string().optional() }))
      .min(2)
      .max(8),
    explanation: md,
  }),
  z.object({
    kind: z.literal("compare"),
    left: z.object({ title: md, points: z.array(md).min(1).max(6) }),
    right: z.object({ title: md, points: z.array(md).min(1).max(6) }),
    explanation: md,
  }),
  z.object({
    // Hand-authored SVG. Only rendered for trusted (sample) content.
    kind: z.literal("svg"),
    svg: md,
    explanation: md,
  }),
]);

export const challengePayload = z.object({
  prompt: md,
  hints: z.array(md).max(4),
  options: z.array(md).min(2).max(6).optional(), // if absent → free response + self-check
  correctIndex: z.number().int().min(0).optional(),
  modelAnswer: md,
  explanation: md,
  followUp: z
    .object({
      question: md,
      options: z.array(md).min(2).max(6),
      correctIndex: z.number().int().min(0),
      explanation: md,
    })
    .optional(),
});

export const videoPayload = z.object({
  src: md,
  poster: z.string().optional(),
  transcript: z.string().optional(),
});

export const PAYLOAD_SCHEMAS = {
  concept: conceptPayload,
  equation: equationPayload,
  mcq: mcqPayload,
  truefalse: trueFalsePayload,
  fillblank: fillBlankPayload,
  numeric: numericPayload,
  flashcard: flashcardPayload,
  mistake: mistakePayload,
  carousel: carouselPayload,
  reel: reelPayload,
  diagram: diagramPayload,
  challenge: challengePayload,
  video: videoPayload,
} satisfies Record<PostType, z.ZodType>;

export type ConceptPayload = z.infer<typeof conceptPayload>;
export type EquationPayload = z.infer<typeof equationPayload>;
export type McqPayload = z.infer<typeof mcqPayload>;
export type TrueFalsePayload = z.infer<typeof trueFalsePayload>;
export type FillBlankPayload = z.infer<typeof fillBlankPayload>;
export type NumericPayload = z.infer<typeof numericPayload>;
export type FlashcardPayload = z.infer<typeof flashcardPayload>;
export type MistakePayload = z.infer<typeof mistakePayload>;
export type CarouselPayload = z.infer<typeof carouselPayload>;
export type ReelPayload = z.infer<typeof reelPayload>;
export type DiagramPayload = z.infer<typeof diagramPayload>;
export type ChallengePayload = z.infer<typeof challengePayload>;
export type VideoPayload = z.infer<typeof videoPayload>;

export type PayloadFor<T extends PostType> = z.infer<(typeof PAYLOAD_SCHEMAS)[T]>;

export type AnyPayload =
  | ConceptPayload
  | EquationPayload
  | McqPayload
  | TrueFalsePayload
  | FillBlankPayload
  | NumericPayload
  | FlashcardPayload
  | MistakePayload
  | CarouselPayload
  | ReelPayload
  | DiagramPayload
  | ChallengePayload
  | VideoPayload;

export function validatePayload(
  type: PostType,
  payload: unknown,
): { ok: true; payload: AnyPayload } | { ok: false; error: string } {
  const schema = PAYLOAD_SCHEMAS[type] as z.ZodType;
  const result = schema.safeParse(payload);
  if (result.success) return { ok: true, payload: result.data as AnyPayload };
  return {
    ok: false,
    error: result.error.issues
      .map((i) => `${i.path.join(".") || "payload"}: ${i.message}`)
      .join("; "),
  };
}

export const DOC_KINDS = [
  "lecture",
  "notes",
  "textbook",
  "homework",
  "practice_exam",
  "study_guide",
  "other",
] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const DOC_KIND_LABELS: Record<DocKind, string> = {
  lecture: "Lecture slides",
  notes: "Lecture notes",
  textbook: "Textbook excerpt",
  homework: "Homework",
  practice_exam: "Practice exam",
  study_guide: "Study guide",
  other: "Other",
};

export const VISIBILITIES = ["private", "followers", "group", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const ORIGINS = ["sample", "ai", "offline", "user", "instructor"] as const;
export type Origin = (typeof ORIGINS)[number];

/** Plain-text rendering of a payload, used for search indexing and AI context. */
export function payloadToText(type: PostType, p: AnyPayload): string {
  const parts: string[] = [];
  const push = (...s: (string | undefined)[]) =>
    s.forEach((x) => x && parts.push(x));
  switch (type) {
    case "concept": {
      const c = p as ConceptPayload;
      push(c.headline, ...c.points, c.explanation, c.example, c.realWorld);
      break;
    }
    case "equation": {
      const e = p as EquationPayload;
      push(e.name, e.latex, e.explanation, e.whenToUse, e.pitfalls);
      e.variables.forEach((v) => push(`${v.symbol}: ${v.meaning}`));
      break;
    }
    case "mcq": {
      const m = p as McqPayload;
      push(m.question, ...m.options, m.explanation);
      break;
    }
    case "truefalse": {
      const t = p as TrueFalsePayload;
      push(t.statement, t.explanation);
      break;
    }
    case "fillblank": {
      const f = p as FillBlankPayload;
      push(f.text, ...f.answers, f.explanation);
      break;
    }
    case "numeric": {
      const n = p as NumericPayload;
      push(n.question, ...n.steps);
      break;
    }
    case "flashcard": {
      const f = p as FlashcardPayload;
      push(f.front, f.back);
      break;
    }
    case "mistake": {
      const m = p as MistakePayload;
      push(m.wrong, m.right, m.why, m.tip);
      break;
    }
    case "carousel": {
      (p as CarouselPayload).slides.forEach((s) => push(s.title, s.body));
      break;
    }
    case "reel": {
      const r = p as ReelPayload;
      r.scenes.forEach((s) => push(s.text, s.latex));
      push(r.summary);
      break;
    }
    case "diagram": {
      const d = p as DiagramPayload;
      push(d.explanation);
      if (d.kind === "flow") d.steps.forEach((s) => push(s.title, s.detail));
      if (d.kind === "compare")
        push(d.left.title, ...d.left.points, d.right.title, ...d.right.points);
      break;
    }
    case "challenge": {
      const c = p as ChallengePayload;
      push(c.prompt, ...(c.options ?? []), c.modelAnswer, c.explanation);
      break;
    }
    case "video": {
      push((p as VideoPayload).transcript);
      break;
    }
  }
  return parts.join("\n");
}
