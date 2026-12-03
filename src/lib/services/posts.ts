import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Post } from "@/lib/db/schema";
import { payloadToText, type AnyPayload, type PostType } from "@/lib/posts/schema";
import { itemRatingForDifficulty } from "@/lib/learning/elo";
import { indexPost } from "@/lib/search/fts";
import { similarity } from "@/lib/generate/verify";
import { newId } from "@/lib/api";

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .slice(0, 60) || "topic";
}

/** Finds a course topic by (fuzzy) name or creates it. */
export function resolveTopic(courseId: string, name: string, description = ""): string {
  const clean = name.trim().slice(0, 80) || "General";
  const existing = db.select().from(schema.topics).where(eq(schema.topics.courseId, courseId)).all();
  const exact = existing.find((t) => t.name.toLowerCase() === clean.toLowerCase() || t.slug === slugify(clean));
  if (exact) return exact.id;
  const close = existing
    .map((t) => ({ t, s: similarity(t.name, clean) }))
    .sort((a, b) => b.s - a.s)[0];
  if (close && close.s >= 0.6) return close.t.id;
  const id = newId();
  db.insert(schema.topics).values({ id, courseId, name: clean, slug: slugify(clean), description }).run();
  return id;
}

export interface NewPost {
  authorId: string;
  courseId: string;
  topicId: string | null;
  type: PostType;
  title: string;
  caption?: string;
  payload: AnyPayload;
  difficulty: number;
  tags?: string[];
  status: "draft" | "published";
  visibility: "private" | "followers" | "group" | "public";
  groupId?: string | null;
  origin: Post["origin"];
  sourceDocumentId?: string | null;
  sourceSectionId?: string | null;
  sourceLocator?: string | null;
  sourceExcerpt?: string | null;
  sourceVerified?: boolean;
  uncertaintyNote?: string | null;
  generationJobId?: string | null;
  createdAt?: number;
  likeCount?: number;
  saveCount?: number;
}

export function createPost(p: NewPost): string {
  const id = newId();
  const difficulty = Math.max(1, Math.min(5, Math.round(p.difficulty)));
  db.insert(schema.posts)
    .values({
      id,
      authorId: p.authorId,
      courseId: p.courseId,
      topicId: p.topicId,
      type: p.type,
      title: p.title.slice(0, 200),
      caption: p.caption ?? "",
      payload: p.payload as Record<string, unknown>,
      difficulty,
      itemRating: itemRatingForDifficulty(difficulty),
      tags: p.tags ?? [],
      status: p.status,
      visibility: p.visibility,
      groupId: p.groupId ?? null,
      origin: p.origin,
      sourceDocumentId: p.sourceDocumentId ?? null,
      sourceSectionId: p.sourceSectionId ?? null,
      sourceLocator: p.sourceLocator ?? null,
      sourceExcerpt: p.sourceExcerpt ?? null,
      sourceVerified: p.sourceVerified ?? false,
      uncertaintyNote: p.uncertaintyNote ?? null,
      generationJobId: p.generationJobId ?? null,
      likeCount: p.likeCount ?? 0,
      saveCount: p.saveCount ?? 0,
      createdAt: p.createdAt ?? Date.now(),
    })
    .run();
  indexPost({ id, title: p.title, body: `${p.caption ?? ""}\n${payloadToText(p.type, p.payload)}` });
  return id;
}

export function reindexPost(post: Post) {
  indexPost({ id: post.id, title: post.title, body: `${post.caption}\n${payloadToText(post.type as PostType, post.payload as AnyPayload)}` });
}

export function getPost(id: string): Post | undefined {
  return db.select().from(schema.posts).where(eq(schema.posts.id, id)).get();
}

export function toggleLike(userId: string, postId: string, on: boolean): number {
  const p = schema.posts;
  if (on) {
    const r = db.insert(schema.likes).values({ userId, postId }).onConflictDoNothing().run();
    if (r.changes) db.update(p).set({ likeCount: sql`${p.likeCount} + 1` }).where(eq(p.id, postId)).run();
  } else {
    const r = db.delete(schema.likes).where(and(eq(schema.likes.userId, userId), eq(schema.likes.postId, postId))).run();
    if (r.changes) db.update(p).set({ likeCount: sql`max(0, ${p.likeCount} - 1)` }).where(eq(p.id, postId)).run();
  }
  return db.select({ n: p.likeCount }).from(p).where(eq(p.id, postId)).get()?.n ?? 0;
}

export function toggleSave(userId: string, postId: string, on: boolean): number {
  const p = schema.posts;
  if (on) {
    const r = db.insert(schema.saves).values({ userId, postId }).onConflictDoNothing().run();
    if (r.changes) db.update(p).set({ saveCount: sql`${p.saveCount} + 1` }).where(eq(p.id, postId)).run();
  } else {
    const r = db.delete(schema.saves).where(and(eq(schema.saves.userId, userId), eq(schema.saves.postId, postId))).run();
    if (r.changes) db.update(p).set({ saveCount: sql`max(0, ${p.saveCount} - 1)` }).where(eq(p.id, postId)).run();
  }
  return db.select({ n: p.saveCount }).from(p).where(eq(p.id, postId)).get()?.n ?? 0;
}
