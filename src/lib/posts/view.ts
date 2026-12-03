import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Post } from "@/lib/db/schema";
import { retrievability } from "@/lib/learning/srs";
import type { PostView } from "./view-types";
import type { PostType } from "./schema";

/** Loads full client-ready views for a set of posts (batched queries), preserving order. */
export function loadPostViews(postsOrIds: (Post | string)[], viewerId: string, now = Date.now()): PostView[] {
  if (!postsOrIds.length) return [];
  const ids = postsOrIds.map((p) => (typeof p === "string" ? p : p.id));
  const given = postsOrIds.filter((p): p is Post => typeof p !== "string");
  const missing = ids.filter((id) => !given.some((p) => p.id === id));
  const rows: Post[] = [
    ...given,
    ...(missing.length ? db.select().from(schema.posts).where(inArray(schema.posts.id, missing)).all() : []),
  ];
  const byId = new Map(rows.map((r) => [r.id, r]));

  const uniq = <T,>(a: T[]) => [...new Set(a)];
  const authorIds = uniq(rows.map((r) => r.authorId));
  const courseIds = uniq(rows.map((r) => r.courseId));
  const topicIds = uniq(rows.map((r) => r.topicId).filter(Boolean) as string[]);
  const docIds = uniq(rows.map((r) => r.sourceDocumentId).filter(Boolean) as string[]);

  const authors = new Map(
    db
      .select({
        id: schema.users.id,
        username: schema.users.username,
        displayName: schema.users.displayName,
        avatarHue: schema.users.avatarHue,
        isOfficial: schema.users.isOfficial,
      })
      .from(schema.users)
      .where(inArray(schema.users.id, authorIds))
      .all()
      .map((u) => [u.id, u]),
  );
  const courses = new Map(
    db
      .select({
        id: schema.courses.id,
        name: schema.courses.name,
        code: schema.courses.code,
        color: schema.courses.color,
        emoji: schema.courses.emoji,
        subject: schema.courses.subject,
      })
      .from(schema.courses)
      .where(inArray(schema.courses.id, courseIds))
      .all()
      .map((c) => [c.id, c]),
  );
  const topics = new Map(
    topicIds.length
      ? db
          .select({ id: schema.topics.id, name: schema.topics.name, slug: schema.topics.slug })
          .from(schema.topics)
          .where(inArray(schema.topics.id, topicIds))
          .all()
          .map((t) => [t.id, t])
      : [],
  );
  const docs = new Map(
    docIds.length
      ? db
          .select({ id: schema.documents.id, title: schema.documents.title, ownerId: schema.documents.ownerId })
          .from(schema.documents)
          .where(inArray(schema.documents.id, docIds))
          .all()
          .map((d) => [d.id, d])
      : [],
  );
  const liked = new Set(
    db
      .select({ postId: schema.likes.postId })
      .from(schema.likes)
      .where(and(eq(schema.likes.userId, viewerId), inArray(schema.likes.postId, ids)))
      .all()
      .map((r) => r.postId),
  );
  const saved = new Set(
    db
      .select({ postId: schema.saves.postId })
      .from(schema.saves)
      .where(and(eq(schema.saves.userId, viewerId), inArray(schema.saves.postId, ids)))
      .all()
      .map((r) => r.postId),
  );
  const cards = new Map(
    db
      .select()
      .from(schema.srsCards)
      .where(and(eq(schema.srsCards.userId, viewerId), inArray(schema.srsCards.postId, ids)))
      .all()
      .map((c) => [c.postId, c]),
  );

  // SQLite returns the row matching max() for bare columns: the latest attempt per post.
  const lastAttempts = new Map(
    db
      .select({
        postId: schema.attempts.postId,
        correct: schema.attempts.correct,
        at: sql<number>`max(${schema.attempts.createdAt})`,
      })
      .from(schema.attempts)
      .where(and(eq(schema.attempts.userId, viewerId), inArray(schema.attempts.postId, ids)))
      .groupBy(schema.attempts.postId)
      .all()
      .map((a) => [a.postId as string, { correct: !!a.correct, at: a.at }]),
  );

  const out: PostView[] = [];
  for (const id of ids) {
    const r = byId.get(id);
    if (!r) continue;
    const author = authors.get(r.authorId);
    const course = courses.get(r.courseId);
    if (!author || !course) continue;
    const card = cards.get(id);
    const doc = r.sourceDocumentId ? docs.get(r.sourceDocumentId) : undefined;
    // Never leak titles of someone else's private documents: show locator only.
    const docVisible = !!doc && (doc.ownerId === viewerId || r.origin === "sample" || r.visibility === "public");
    out.push({
      id: r.id,
      type: r.type as PostType,
      title: r.title,
      caption: r.caption,
      payload: r.payload,
      difficulty: r.difficulty,
      tags: r.tags,
      status: r.status,
      visibility: r.visibility,
      origin: r.origin,
      createdAt: r.createdAt,
      author,
      course,
      topic: r.topicId ? (topics.get(r.topicId) ?? null) : null,
      source:
        r.sourceLocator || r.sourceExcerpt || doc
          ? {
              documentId: docVisible ? (doc?.id ?? null) : null,
              documentTitle: docVisible ? (doc?.title ?? null) : doc ? "Course material" : null,
              locator: r.sourceLocator,
              excerpt: r.sourceExcerpt,
              verified: r.sourceVerified,
            }
          : null,
      uncertaintyNote: r.uncertaintyNote,
      counts: { likes: r.likeCount, comments: r.commentCount, saves: r.saveCount, shares: r.shareCount },
      viewer: {
        liked: liked.has(id),
        saved: saved.has(id),
        isOwner: r.authorId === viewerId,
        card:
          card && card.reps > 0
            ? { isDue: card.due <= now, retrievability: retrievability(card, now), due: card.due, reps: card.reps }
            : null,
        lastAttempt: lastAttempts.get(id) ?? null,
      },
    });
  }
  return out;
}

/** SQL-level visibility rule: can `viewerId` see this post? */
export function canView(post: Post, viewerId: string, followingIds: Set<string>, groupIds: Set<string>): boolean {
  if (post.authorId === viewerId) return true;
  if (post.status !== "published") return false;
  switch (post.visibility) {
    case "public":
      return true;
    case "followers":
      return followingIds.has(post.authorId);
    case "group":
      return !!post.groupId && groupIds.has(post.groupId);
    default:
      return false;
  }
}

export function viewerGraph(viewerId: string) {
  const following = new Set(
    db
      .select({ id: schema.follows.followingId })
      .from(schema.follows)
      .where(eq(schema.follows.followerId, viewerId))
      .all()
      .map((r) => r.id),
  );
  const groups = new Set(
    db
      .select({ id: schema.groupMembers.groupId })
      .from(schema.groupMembers)
      .where(eq(schema.groupMembers.userId, viewerId))
      .all()
      .map((r) => r.id),
  );
  return { following, groups };
}
