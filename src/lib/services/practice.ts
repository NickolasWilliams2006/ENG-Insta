import "server-only";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { PracticeItem, PracticeResult, Post } from "@/lib/db/schema";
import { newId, ApiError } from "@/lib/api";
import { canView, viewerGraph } from "@/lib/posts/view";
import { aiAvailable, complete, completeJson, AiRefusalError } from "@/lib/ai/client";
import { searchSections } from "@/lib/search/fts";
import { quoteAppearsIn } from "@/lib/generate/verify";
import { LEVEL_SCORE } from "@/lib/learning/mastery";
import { gradeFillBlank, gradeMcq, gradeNumeric, gradeTrueFalse } from "@/lib/posts/grading";
import {
  validatePayload,
  type FillBlankPayload,
  type McqPayload,
  type NumericPayload,
  type TrueFalsePayload,
  type FlashcardPayload,
  type ChallengePayload,
} from "@/lib/posts/schema";
import { recordAttempt } from "./learning";
import { mulberry32 } from "@/lib/recommender/score";

/*
 * Practice exams are assembled from three labeled sources:
 *  - "instructor": questions from instructor-provided files (practice exams, homework keys)
 *  - "bank":       published questions the student can already see (sample library, their own posts)
 *  - "ai":         new questions written by Claude from the student's own documents (when configured)
 * Every item keeps its source so the exam view can label it.
 */

const BANK_TYPES = ["mcq", "truefalse", "numeric", "fillblank", "flashcard", "challenge"] as const;
const SECTION_FOR: Record<PracticeItem["type"], PracticeItem["section"]> = {
  mcq: "multiple_choice",
  truefalse: "multiple_choice",
  fillblank: "short_answer",
  numeric: "calculation",
  short: "conceptual",
};
const POINTS: Record<PracticeItem["type"], number> = { mcq: 2, truefalse: 1, fillblank: 2, numeric: 4, short: 4 };

export interface BuildOptions {
  examId?: string | null;
  courseId: string;
  topicIds?: string[];
  questionCount?: number;
  timeLimitMin?: number;
  engine?: "auto" | "offline" | "claude";
}

function postToItem(p: Post, origin: PracticeItem["origin"], docTitle: string | null): PracticeItem | null {
  const base = { id: newId(), topicId: p.topicId, origin, postId: p.id, sourceLocator: p.sourceLocator, sourceDocumentTitle: docTitle };
  switch (p.type) {
    case "mcq":
    case "truefalse":
    case "numeric":
    case "fillblank":
      return { ...base, type: p.type, section: SECTION_FOR[p.type], points: POINTS[p.type], payload: p.payload };
    case "flashcard": {
      const f = p.payload as FlashcardPayload;
      return {
        ...base,
        type: "short",
        section: "conceptual",
        points: POINTS.short,
        payload: { question: f.front, modelAnswer: f.back },
      };
    }
    case "challenge": {
      const c = p.payload as ChallengePayload;
      if (c.options && c.correctIndex !== undefined) {
        return {
          ...base,
          type: "mcq",
          section: "multiple_choice",
          points: 3,
          payload: { question: c.prompt, options: c.options, correctIndex: c.correctIndex, explanation: c.explanation },
        };
      }
      return { ...base, type: "short", section: "conceptual", points: POINTS.short, payload: { question: c.prompt, modelAnswer: c.modelAnswer, explanation: c.explanation } };
    }
    default:
      return null;
  }
}

/** Picks bank questions, favoring weak / unpracticed topics and covering every exam topic. */
function pickFromBank(userId: string, courseId: string, topicIds: string[], count: number, difficulty: "easier" | "balanced" | "harder", seed: number) {
  const { following, groups } = viewerGraph(userId);
  const where = [eq(schema.posts.courseId, courseId), inArray(schema.posts.type, [...BANK_TYPES])];
  if (topicIds.length) where.push(inArray(schema.posts.topicId, topicIds));
  const candidates = db
    .select()
    .from(schema.posts)
    .where(and(...where))
    .all()
    .filter((p) => p.status === "published" && canView(p, userId, following, groups));

  const mastery = new Map(
    db.select().from(schema.topicMastery).where(eq(schema.topicMastery.userId, userId)).all().map((m) => [m.topicId, m]),
  );
  const rand = mulberry32(seed);
  const targetDiff = difficulty === "easier" ? 2 : difficulty === "harder" ? 4 : 3;
  const scored = candidates.map((p) => {
    const m = p.topicId ? mastery.get(p.topicId) : undefined;
    const weakness = 1 - (m ? LEVEL_SCORE[m.level as keyof typeof LEVEL_SCORE] ?? 0 : 0);
    const diffFit = 1 - Math.abs(p.difficulty - targetDiff) / 4;
    const instructorBoost = p.origin === "instructor" ? 0.4 : 0;
    const typeBoost = p.type === "numeric" ? 0.15 : p.type === "flashcard" ? -0.15 : 0;
    return { p, s: weakness * 1.2 + diffFit + instructorBoost + typeBoost + rand() * 0.5 };
  });
  scored.sort((a, b) => b.s - a.s);

  // Round-robin across topics so every exam topic appears.
  const byTopic = new Map<string, Post[]>();
  for (const { p } of scored) {
    const k = p.topicId ?? "none";
    if (!byTopic.has(k)) byTopic.set(k, []);
    byTopic.get(k)!.push(p);
  }
  const picked: Post[] = [];
  const queues = [...byTopic.values()];
  while (picked.length < count && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) picked.push(next);
      if (picked.length >= count) break;
    }
  }
  return picked;
}

const aiItemSchema = z.object({
  type: z.enum(["mcq", "numeric", "short"]),
  topic: z.string(),
  section: z.string().describe("S# id of the source passage"),
  evidence: z.string().describe("verbatim quote from that passage supporting the answer"),
  payload: z.record(z.string(), z.unknown()),
});
const aiExamSchema = z.object({ items: z.array(aiItemSchema).max(20) });

const shortSchema = z.object({ question: z.string().min(5), modelAnswer: z.string().min(1), rubric: z.array(z.string()).max(6).optional() });

/** Writes new exam-style questions from the student's own material, grounded passage by passage. */
async function generateAiItems(userId: string, courseId: string, topicNames: Map<string, string>, count: number, difficulty: string): Promise<PracticeItem[]> {
  const ownerIds = [userId, ...db.select({ id: schema.courses.ownerId }).from(schema.courses).where(eq(schema.courses.id, courseId)).all().map((r) => r.id)];
  const passages: { id: string; topicId: string | null; docTitle: string; locator: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const [topicId, name] of topicNames) {
    for (const hit of searchSections(name, { ownerIds, courseIds: [courseId], limit: 3 })) {
      if (seen.has(hit.sectionId)) continue;
      seen.add(hit.sectionId);
      const sec = db.select().from(schema.docSections).where(eq(schema.docSections.id, hit.sectionId)).get();
      const doc = sec ? db.select().from(schema.documents).where(eq(schema.documents.id, sec.documentId)).get() : undefined;
      if (sec && doc) passages.push({ id: `S${passages.length + 1}`, topicId, docTitle: doc.title, locator: sec.locator, text: sec.text.slice(0, 3000) });
    }
  }
  if (!passages.length) return [];
  const res = await completeJson(aiExamSchema, {
    system: `You write practice exam questions for a university course, using ONLY the provided source passages.
Rules:
- Every question must be answerable from a single passage; cite it in "section" and quote the supporting text verbatim in "evidence".
- Never invent facts, constants, or equations that are not in the passage. If a passage lacks enough detail, skip it.
- Mix types: "mcq" payload {question, options[4], correctIndex, explanation}; "numeric" payload {question, answer:number, units?, tolerance?, steps[], explanation?} — only when the passage gives every needed value or formula; "short" payload {question, modelAnswer, rubric[2-4]}.
- Use LaTeX in $...$ for math. Difficulty target: ${difficulty}.
Return JSON: {"items":[...]}.`,
    messages: [
      {
        role: "user",
        content: `Write ${count} exam questions.\n\n${passages.map((p) => `<passage id="${p.id}" topic="${topicNames.get(p.topicId ?? "") ?? ""}" source="${p.docTitle}, ${p.locator}">\n${p.text}\n</passage>`).join("\n\n")}`,
      },
    ],
    maxTokens: 16000,
  });
  const out: PracticeItem[] = [];
  for (const it of res.items) {
    const passage = passages.find((p) => p.id === it.section);
    if (!passage || !quoteAppearsIn(it.evidence, passage.text)) continue; // ungrounded → drop
    let payload: Record<string, unknown> | null = null;
    if (it.type === "short") {
      const v = shortSchema.safeParse(it.payload);
      payload = v.success ? v.data : null;
    } else {
      const v = validatePayload(it.type, it.payload);
      payload = v.ok ? (v.payload as Record<string, unknown>) : null;
    }
    if (!payload) continue;
    out.push({
      id: newId(),
      type: it.type,
      section: SECTION_FOR[it.type],
      points: POINTS[it.type],
      topicId: passage.topicId,
      payload,
      origin: "ai",
      sourceLocator: passage.locator,
      sourceDocumentTitle: passage.docTitle,
    });
  }
  return out;
}

export async function buildPracticeExam(userId: string, opts: BuildOptions): Promise<string> {
  const exam = opts.examId
    ? db.select().from(schema.exams).where(and(eq(schema.exams.id, opts.examId), eq(schema.exams.userId, userId))).get()
    : undefined;
  if (opts.examId && !exam) throw new ApiError(404, "Exam not found");
  const courseId = exam?.courseId ?? opts.courseId;
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, courseId)).get();
  if (!course) throw new ApiError(404, "Course not found");
  const topicIds = opts.topicIds?.length ? opts.topicIds : exam?.topicIds ?? [];
  const count = opts.questionCount ?? 12;
  const difficulty = exam?.difficulty ?? "balanced";
  const useAi = opts.engine !== "offline" && aiAvailable();
  if (opts.engine === "claude" && !aiAvailable()) throw new ApiError(400, "AI practice exams need ANTHROPIC_API_KEY. Use the question-bank exam instead.");

  const id = newId();
  db.insert(schema.practiceExams)
    .values({
      id,
      userId,
      examId: exam?.id ?? null,
      courseId,
      title: `${exam?.name ?? course.name} · Practice ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      engine: useAi ? "claude" : "bank",
      status: "generating",
      timeLimitMin: opts.timeLimitMin ?? Math.max(10, Math.round(count * 2.5)),
    })
    .run();

  try {
    const aiCount = useAi ? Math.round(count * 0.5) : 0;
    const bank = pickFromBank(userId, courseId, topicIds, count - aiCount, difficulty, Date.now() % 1e9);
    const docTitles = new Map(
      db
        .select({ id: schema.documents.id, title: schema.documents.title })
        .from(schema.documents)
        .where(inArray(schema.documents.id, bank.map((p) => p.sourceDocumentId).filter(Boolean) as string[]))
        .all()
        .map((d) => [d.id, d.title]),
    );
    const bankItems = bank
      .map((p) => postToItem(p, p.origin === "instructor" ? "instructor" : "bank", p.sourceDocumentId ? docTitles.get(p.sourceDocumentId) ?? null : null))
      .filter((x): x is PracticeItem => !!x);

    let aiItems: PracticeItem[] = [];
    let note: string | null = null;
    if (useAi) {
      const names = new Map(
        (topicIds.length
          ? db.select().from(schema.topics).where(inArray(schema.topics.id, topicIds)).all()
          : db.select().from(schema.topics).where(eq(schema.topics.courseId, courseId)).all()
        ).map((t) => [t.id, t.name]),
      );
      try {
        aiItems = await generateAiItems(userId, courseId, names, aiCount, difficulty);
      } catch (e) {
        note = e instanceof AiRefusalError ? e.message : "AI question writing failed; this exam uses your question bank only.";
        console.error("[practice]", e);
      }
      if (aiItems.length < aiCount) {
        const extra = pickFromBank(userId, courseId, topicIds, count, difficulty, 7)
          .filter((p) => !bank.some((b) => b.id === p.id))
          .slice(0, aiCount - aiItems.length)
          .map((p) => postToItem(p, p.origin === "instructor" ? "instructor" : "bank", null))
          .filter((x): x is PracticeItem => !!x);
        bankItems.push(...extra);
      }
    }
    const order: PracticeItem["section"][] = ["multiple_choice", "short_answer", "calculation", "conceptual"];
    const items = [...bankItems, ...aiItems].sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section));
    if (!items.length) throw new Error("No questions available for these topics yet. Upload material or generate posts first.");
    db.update(schema.practiceExams)
      .set({ items, status: "ready", error: note })
      .where(eq(schema.practiceExams.id, id))
      .run();
  } catch (e) {
    db.update(schema.practiceExams)
      .set({ status: "failed", error: (e as Error).message })
      .where(eq(schema.practiceExams.id, id))
      .run();
  }
  return id;
}

/** Strips answers so an in-progress exam can't be read from the network tab. */
export function redactItem(item: PracticeItem): PracticeItem {
  const p = { ...item.payload };
  for (const k of ["correctIndex", "answer", "answers", "explanation", "optionExplanations", "steps", "commonMistakes", "modelAnswer", "rubric", "hint"]) delete p[k];
  return { ...item, payload: p };
}

export interface PracticeResponse {
  selected?: number;
  boolean?: boolean;
  text?: string;
}

async function gradeShortWithAi(question: string, modelAnswer: string, rubric: string[] | undefined, answer: string) {
  const schemaOut = z.object({ score: z.number().min(0).max(1), feedback: z.string() });
  const text = await complete({
    system:
      "You grade a student's short answer against the model answer and rubric. Be fair and specific. Respond with JSON {\"score\": 0..1, \"feedback\": \"one or two sentences\"}. Do not reveal anything beyond the model answer.",
    messages: [
      {
        role: "user",
        content: `Question: ${question}\nModel answer: ${modelAnswer}\nRubric: ${(rubric ?? []).join("; ") || "(none)"}\nStudent answer: ${answer || "(blank)"}`,
      },
    ],
    maxTokens: 2000,
    effort: "low",
  });
  const m = text.match(/\{[\s\S]*\}/);
  const parsed = m ? schemaOut.safeParse(JSON.parse(m[0])) : null;
  if (!parsed?.success) return null;
  return parsed.data;
}

/** Grades a submitted practice exam and feeds bank items into spaced repetition / mastery. */
export async function submitPracticeExam(userId: string, practiceId: string, responses: Record<string, PracticeResponse>, tzOffset = 0) {
  const pe = db.select().from(schema.practiceExams).where(and(eq(schema.practiceExams.id, practiceId), eq(schema.practiceExams.userId, userId))).get();
  if (!pe) throw new ApiError(404, "Practice exam not found");
  if (pe.status !== "ready") throw new ApiError(409, "This exam has already been submitted");
  const ai = aiAvailable();
  const results: (PracticeResult & { needsSelfGrade?: boolean })[] = [];
  for (const item of pe.items) {
    const r = responses[item.id] ?? {};
    let res: PracticeResult & { needsSelfGrade?: boolean };
    switch (item.type) {
      case "mcq": {
        const g = r.selected === undefined ? { correct: false, score: 0 } : gradeMcq(item.payload as McqPayload, r.selected);
        res = { itemId: item.id, response: r, correct: g.correct, score: g.score };
        break;
      }
      case "truefalse": {
        const g = r.boolean === undefined ? { correct: false, score: 0 } : gradeTrueFalse(item.payload as TrueFalsePayload, r.boolean);
        res = { itemId: item.id, response: r, correct: g.correct, score: g.score };
        break;
      }
      case "fillblank": {
        const g = gradeFillBlank(item.payload as FillBlankPayload, r.text ?? "");
        res = { itemId: item.id, response: r, correct: g.correct, score: g.score, feedback: g.feedback };
        break;
      }
      case "numeric": {
        const g = gradeNumeric(item.payload as NumericPayload, r.text ?? "");
        res = { itemId: item.id, response: r, correct: g.correct, score: g.score, feedback: g.feedback };
        break;
      }
      case "short": {
        const p = item.payload as { question: string; modelAnswer: string; rubric?: string[] };
        const graded = ai && (r.text ?? "").trim() ? await gradeShortWithAi(p.question, p.modelAnswer, p.rubric, r.text ?? "").catch(() => null) : null;
        res = graded
          ? { itemId: item.id, response: r, correct: graded.score >= 0.7, score: graded.score, feedback: `AI-graded: ${graded.feedback}` }
          : (r.text ?? "").trim()
            ? { itemId: item.id, response: r, correct: false, score: 0, needsSelfGrade: true }
            : { itemId: item.id, response: r, correct: false, score: 0, feedback: "No answer" };
        break;
      }
    }
    results.push(res);
  }
  const score = scoreOf(pe.items, results);
  db.update(schema.practiceExams)
    .set({ status: "submitted", results, score, submittedAt: Date.now() })
    .where(eq(schema.practiceExams.id, practiceId))
    .run();
  // Objective bank items are genuine retrieval practice → update SRS + mastery.
  for (const item of pe.items) {
    if (!item.postId || item.type === "short") continue;
    const post = db.select().from(schema.posts).where(eq(schema.posts.id, item.postId)).get();
    const res = results.find((x) => x.itemId === item.id);
    if (post && res) recordAttempt({ userId, post, correct: res.correct, score: res.score, confidence: null, context: "exam", tzOffset });
  }
  return { score };
}

export function applySelfGrades(userId: string, practiceId: string, grades: Record<string, number>, tzOffset = 0) {
  const pe = db.select().from(schema.practiceExams).where(and(eq(schema.practiceExams.id, practiceId), eq(schema.practiceExams.userId, userId))).get();
  if (!pe || pe.status !== "submitted" || !pe.results) throw new ApiError(404, "Practice exam not found");
  const results = pe.results.map((r) => {
    const g = grades[r.itemId];
    const rr = r as PracticeResult & { needsSelfGrade?: boolean };
    if (g === undefined || !rr.needsSelfGrade) return r;
    return { ...r, score: g, correct: g >= 0.7, needsSelfGrade: false, feedback: "Self-graded against the model answer" };
  });
  const score = scoreOf(pe.items, results);
  db.update(schema.practiceExams).set({ results, score }).where(eq(schema.practiceExams.id, practiceId)).run();
  for (const item of pe.items) {
    if (!item.postId || item.type !== "short" || grades[item.id] === undefined) continue;
    const post = db.select().from(schema.posts).where(eq(schema.posts.id, item.postId)).get();
    if (post?.type === "flashcard") {
      const g = grades[item.id];
      recordAttempt({ userId, post, correct: g >= 0.7, confidence: null, selfRating: g >= 1 ? "good" : g >= 0.5 ? "hard" : "again", context: "exam", tzOffset });
    }
  }
  return { score };
}

function scoreOf(items: PracticeItem[], results: PracticeResult[]): number {
  const total = items.reduce((a, i) => a + i.points, 0) || 1;
  const got = items.reduce((a, i) => a + i.points * (results.find((r) => r.itemId === i.id)?.score ?? 0), 0);
  return got / total;
}
