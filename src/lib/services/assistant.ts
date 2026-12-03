import "server-only";
import { and, asc, eq, inArray, desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Citation } from "@/lib/db/schema";
import { searchSections, searchPostIds } from "@/lib/search/fts";
import { userCourseIds, upcomingExams } from "@/lib/recommender";
import { canView, viewerGraph } from "@/lib/posts/view";
import { aiAvailable, streamText } from "@/lib/ai/client";
import { buildStudyPlan, planToMarkdown } from "./progress";
import { newId } from "@/lib/api";

export type AssistantMode = "ask" | "hint" | "explain" | "plan";

export interface Retrieved {
  citations: Citation[];
  passages: { n: number; text: string }[];
  relatedPosts: { id: string; title: string; type: string }[];
}

/** Retrieves the most relevant passages from documents the user can access (own uploads + enrolled course material). */
export function retrieve(userId: string, query: string, courseId?: string | null): Retrieved {
  const courseIds = courseId ? [courseId] : userCourseIds(userId);
  const ownerIds = [
    userId,
    ...new Set(
      courseIds.length
        ? db.select({ id: schema.courses.ownerId }).from(schema.courses).where(inArray(schema.courses.id, courseIds)).all().map((r) => r.id)
        : [],
    ),
  ];
  // Other owners' docs only count if they're public course material; private docs are owner-only.
  const hits = searchSections(query, { ownerIds, courseIds: courseIds.length ? courseIds : undefined, limit: 10 });
  const sectionIds = hits.map((h) => h.sectionId);
  const sections = sectionIds.length ? db.select().from(schema.docSections).where(inArray(schema.docSections.id, sectionIds)).all() : [];
  const docIds = [...new Set(sections.map((s) => s.documentId))];
  const docs = new Map(
    (docIds.length ? db.select().from(schema.documents).where(inArray(schema.documents.id, docIds)).all() : []).map((d) => [d.id, d]),
  );
  const citations: Citation[] = [];
  const passages: { n: number; text: string }[] = [];
  for (const h of hits) {
    const s = sections.find((x) => x.id === h.sectionId);
    const d = s ? docs.get(s.documentId) : undefined;
    if (!s || !d) continue;
    if (d.ownerId !== userId && d.visibility !== "public") continue; // never surface someone else's private upload
    if (citations.length >= 6) break;
    const n = citations.length + 1;
    citations.push({ n, documentId: d.id, documentTitle: d.title, locator: s.locator, excerpt: h.snippet.replace(/[«»]/g, "") });
    passages.push({ n, text: `[${n}] ${d.title} — ${s.locator}${s.heading ? ` (${s.heading})` : ""}\n${s.text.slice(0, 2200)}` });
  }
  const { following, groups } = viewerGraph(userId);
  const postIds = searchPostIds(query, 20);
  const relatedPosts = (postIds.length ? db.select().from(schema.posts).where(inArray(schema.posts.id, postIds)).all() : [])
    .filter((p) => p.status === "published" && canView(p, userId, following, groups) && (!courseIds.length || courseIds.includes(p.courseId)))
    .sort((a, b) => postIds.indexOf(a.id) - postIds.indexOf(b.id))
    .slice(0, 4)
    .map((p) => ({ id: p.id, title: p.title, type: p.type }));
  return { citations, passages, relatedPosts };
}

const SYSTEM = `You are Synapse's study assistant: a patient tutor for a university student.

Grounding rules (most important):
- Base answers on the numbered SOURCE passages from the student's own course materials. Cite them inline like [1] or [2][3].
- If the sources don't cover the question, say so plainly ("Your materials don't cover this"). You may then add general background, clearly labeled "General knowledge (not from your materials):".
- Never invent equations, constants, data, or claims about what the instructor said. If unsure, say what you're unsure about.

Teaching rules:
- When the student is working a problem, give a hint or the next step first and ask them to try — do not dump the full solution unless they ask for it or have already tried.
- Prefer short paragraphs, numbered steps, and a quick check question at the end when useful.
- Write math with LaTeX: inline $...$ and display $$...$$.`;

const MODE_NOTE: Record<AssistantMode, string> = {
  ask: "",
  hint: "The student wants a HINT only. Give the smallest useful nudge (one or two sentences), no final answer.",
  explain: "The student wants a full, clear explanation with a worked example from the sources.",
  plan: "The student wants a study plan. Use the PLAN DATA provided; do not invent dates or scores.",
};

const GENERIC_WORDS = new Set(["intro", "introduction", "engineering", "course", "class", "and", "the", "for", "with", "to", "of", "i", "ii", "iii", "1", "2", "3", "fundamentals", "principles", "basics"]);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Finds the course a message names: the full course name or code counts as a strong match;
 * with `loose`, one distinctive name word (e.g. "physics") is enough when only one course has it.
 */
export function courseFromText(userId: string, text: string, loose = false): string | null {
  const ids = userCourseIds(userId);
  if (!ids.length) return null;
  const courses = db.select({ id: schema.courses.id, name: schema.courses.name, code: schema.courses.code }).from(schema.courses).where(inArray(schema.courses.id, ids)).all();
  const t = ` ${norm(text)} `;
  const tCompact = t.replace(/ /g, "");
  const strong = courses.filter((c) => t.includes(` ${norm(c.name)} `) || (c.code && tCompact.includes(norm(c.code).replace(/ /g, ""))));
  if (strong.length === 1) return strong[0].id;
  if (!loose || strong.length > 1) return null;
  const words = t.trim().split(" ");
  // "physics" matches exactly; abbreviations like "calc", "diff", "aero" match as prefixes.
  const hit = (w: string) => words.some((m) => m === w || (m.length >= 4 && !GENERIC_WORDS.has(m) && w.startsWith(m)));
  const scored = courses
    .map((c) => ({ id: c.id, n: norm(c.name).split(" ").filter((w) => w.length >= 4 && !GENERIC_WORDS.has(w) && hit(w)).length }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n);
  return scored.length === 1 || (scored.length > 1 && scored[0].n > scored[1].n) ? scored[0].id : null;
}

function isPlanRequest(text: string) {
  return /\b(study plan|plan my|schedule|what should i study|prepare for|cram)\b/i.test(text);
}

export interface AssistantTurn {
  threadId: string;
  engine: "claude" | "offline";
  citations: Citation[];
  relatedPosts: Retrieved["relatedPosts"];
  stream: AsyncGenerator<string, void>;
}

/** Runs one assistant turn: stores the user message, retrieves sources, streams the reply, stores it. */
export function assistantTurn(userId: string, opts: { threadId?: string | null; message: string; courseId?: string | null; mode?: AssistantMode; tzOffset?: number }): AssistantTurn {
  let threadId = opts.threadId ?? null;
  if (threadId) {
    const t = db.select().from(schema.assistantThreads).where(and(eq(schema.assistantThreads.id, threadId), eq(schema.assistantThreads.userId, userId))).get();
    if (!t) threadId = null;
  }
  if (!threadId) {
    threadId = newId();
    db.insert(schema.assistantThreads)
      .values({ id: threadId, userId, title: opts.message.slice(0, 80), courseId: opts.courseId ?? null, updatedAt: Date.now() })
      .run();
  }
  const history = db
    .select()
    .from(schema.assistantMessages)
    .where(eq(schema.assistantMessages.threadId, threadId))
    .orderBy(asc(schema.assistantMessages.createdAt))
    .all()
    .slice(-12);
  db.insert(schema.assistantMessages).values({ id: newId(), threadId, role: "user", content: opts.message }).run();

  const mode: AssistantMode = opts.mode ?? (isPlanRequest(opts.message) ? "plan" : "ask");
  // No course picked? Use one the message names ("…for Engineering Physics II", "PHYS 2306").
  const courseId = opts.courseId || courseFromText(userId, opts.message, mode === "plan");
  // A plan comes from exam dates and progress data, not document passages, so it cites none.
  const retrieved: Retrieved = mode === "plan" ? { citations: [], passages: [], relatedPosts: [] } : retrieve(userId, opts.message, courseId);
  let planData: string | null = null;
  let planNote: string | null = null;
  if (mode === "plan") {
    const exam = upcomingExams(userId).sort((a, b) => a.daysUntil - b.daysUntil).find((e) => !courseId || e.courseId === courseId);
    const plan = exam ? buildStudyPlan(userId, exam.id, opts.tzOffset ?? 0) : null;
    planData = plan ? planToMarkdown(plan) : null;
    if (!exam && courseId) {
      const c = db.select({ name: schema.courses.name }).from(schema.courses).where(eq(schema.courses.id, courseId)).get();
      planNote = `You don't have an upcoming exam for ${c?.name ?? "that course"} yet. Add one under Study → Exams (date, topics, goal) and I'll build a day-by-day plan from your due reviews and weakest topics.`;
    }
  }
  const engine = aiAvailable() ? "claude" : "offline";
  const tid = threadId;

  async function* run(): AsyncGenerator<string, void> {
    let full = "";
    try {
      if (engine === "claude") {
        const sources = retrieved.passages.length ? retrieved.passages.map((p) => p.text).join("\n\n") : "(no matching passages found in the student's materials)";
        const context = `<sources>\n${sources}\n</sources>${planData ? `\n\n<plan_data>\n${planData}\n</plan_data>` : ""}${planNote ? `\n\n<plan_data>${planNote}</plan_data>` : ""}${MODE_NOTE[mode] ? `\n\n<mode>${MODE_NOTE[mode]}</mode>` : ""}`;
        const gen = streamText({
          system: SYSTEM,
          messages: [
            ...history.map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content: `${context}\n\n${opts.message}` },
          ],
          maxTokens: 8000,
          effort: mode === "explain" || mode === "plan" ? "medium" : "low",
        });
        let res = await gen.next();
        while (!res.done) {
          full += res.value;
          yield res.value;
          res = await gen.next();
        }
        if (res.value?.refused) {
          const msg = "\n\n_I can't help with that request._";
          full += msg;
          yield msg;
        }
      } else {
        full = offlineAnswer(opts.message, mode, retrieved, planData, planNote);
        // Emit in small chunks so the UI behaves the same as streaming.
        for (const chunk of full.match(/[\s\S]{1,40}/g) ?? []) yield chunk;
      }
    } catch (e) {
      console.error("[assistant]", e);
      const msg = full ? "\n\n_(The response was interrupted.)_" : "Sorry — the assistant couldn't respond. Try again in a moment.";
      full += msg;
      yield msg;
    } finally {
      db.insert(schema.assistantMessages)
        .values({ id: newId(), threadId: tid, role: "assistant", content: full, citations: retrieved.citations, engine })
        .run();
      db.update(schema.assistantThreads).set({ updatedAt: Date.now() }).where(eq(schema.assistantThreads.id, tid)).run();
    }
  }

  return { threadId, engine, citations: retrieved.citations, relatedPosts: retrieved.relatedPosts, stream: run() };
}

/** Honest no-AI fallback: quote the most relevant passages and point to practice posts. */
function offlineAnswer(question: string, mode: AssistantMode, r: Retrieved, planData: string | null, planNote: string | null = null): string {
  const parts: string[] = [];
  if (mode === "plan") {
    parts.push(planData ? `Here's a plan built from your exam date, due reviews, and weakest topics:\n\n${planData}` : planNote ?? "Add an exam (Study → Exams) and I can build a day-by-day plan from your progress data.");
    return parts.join("\n\n");
  }
  if (!r.citations.length) {
    parts.push(
      `I couldn't find anything about "${question.slice(0, 80)}" in your course materials.`,
      "Try different keywords, or upload the lecture that covers it.",
    );
  } else {
    parts.push("Here's what your materials say (offline mode quotes your sources directly, it doesn't paraphrase or solve):");
    for (const c of r.citations.slice(0, 3)) {
      parts.push(`> ${c.excerpt.trim()}\n>\n> — ${c.documentTitle}, ${c.locator} [${c.n}]`);
    }
  }
  if (r.relatedPosts.length) {
    parts.push(`**Practice:** ${r.relatedPosts.map((p) => `[${p.title}](/post/${p.id})`).join(" · ")}`);
  }
  parts.push("_Add ANTHROPIC_API_KEY on the server for explanations, hints, and worked solutions grounded in these sources._");
  return parts.join("\n\n");
}

export function listThreads(userId: string) {
  return db
    .select()
    .from(schema.assistantThreads)
    .where(eq(schema.assistantThreads.userId, userId))
    .orderBy(desc(schema.assistantThreads.updatedAt))
    .limit(30)
    .all();
}

export function getThread(userId: string, threadId: string) {
  const thread = db.select().from(schema.assistantThreads).where(and(eq(schema.assistantThreads.id, threadId), eq(schema.assistantThreads.userId, userId))).get();
  if (!thread) return null;
  const messages = db
    .select()
    .from(schema.assistantMessages)
    .where(eq(schema.assistantMessages.threadId, threadId))
    .orderBy(asc(schema.assistantMessages.createdAt))
    .all();
  return { thread, messages };
}
