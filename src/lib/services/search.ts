import "server-only";
import { and, eq, inArray, like, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { searchPostIds } from "@/lib/search/fts";
import { canView, loadPostViews, viewerGraph } from "@/lib/posts/view";
import { userCourseIds } from "@/lib/recommender";
import type { PostView, UserMini } from "@/lib/posts/view-types";

export interface SearchResults {
  query: string;
  posts: PostView[];
  users: (UserMini & { bio: string })[];
  courses: { id: string; name: string; code: string; emoji: string; color: string; subject: string; enrolled: boolean }[];
  topics: { id: string; name: string; courseId: string; courseName: string }[];
}

const escapeLike = (s: string) => s.replace(/[%_\\]/g, (c) => `\\${c}`);

/** Full-text search across posts (BM25) plus name search over people, courses, and topics. */
export function searchAll(userId: string, q: string, limit = 24): SearchResults {
  const query = q.trim();
  if (!query) return { query, posts: [], users: [], courses: [], topics: [] };
  const pattern = `%${escapeLike(query)}%`;
  const { following, groups } = viewerGraph(userId);

  let ids = searchPostIds(query, limit * 4);
  if (!ids.length) {
    ids = db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(sql`${schema.posts.title} LIKE ${pattern} ESCAPE '\\'`)
      .limit(limit * 4)
      .all()
      .map((r) => r.id);
  }
  const rows = ids.length ? db.select().from(schema.posts).where(inArray(schema.posts.id, ids)).all() : [];
  const order = new Map(ids.map((id, i) => [id, i]));
  const visible = rows
    .filter((p) => p.status === "published" && canView(p, userId, following, groups))
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
    .slice(0, limit);

  const users = db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      displayName: schema.users.displayName,
      avatarHue: schema.users.avatarHue,
      isOfficial: schema.users.isOfficial,
      bio: schema.users.bio,
    })
    .from(schema.users)
    .where(
      or(
        sql`${schema.users.username} LIKE ${pattern} ESCAPE '\\'`,
        sql`${schema.users.displayName} LIKE ${pattern} ESCAPE '\\'`,
      ),
    )
    .limit(8)
    .all();

  const mine = new Set(userCourseIds(userId));
  const courses = db
    .select()
    .from(schema.courses)
    .where(
      and(
        or(eq(schema.courses.visibility, "public"), eq(schema.courses.ownerId, userId)),
        or(like(schema.courses.name, pattern), like(schema.courses.code, pattern), like(schema.courses.subject, pattern)),
      ),
    )
    .limit(8)
    .all()
    .map((c) => ({ id: c.id, name: c.name, code: c.code, emoji: c.emoji, color: c.color, subject: c.subject, enrolled: mine.has(c.id) }));

  const topics = db
    .select({ id: schema.topics.id, name: schema.topics.name, courseId: schema.topics.courseId, courseName: schema.courses.name })
    .from(schema.topics)
    .innerJoin(schema.courses, eq(schema.courses.id, schema.topics.courseId))
    .where(and(like(schema.topics.name, pattern), or(eq(schema.courses.visibility, "public"), eq(schema.courses.ownerId, userId))))
    .limit(10)
    .all();

  return { query, posts: loadPostViews(visible, userId), users, courses, topics };
}

/** Explore grid when there's no query: popular and recent public posts plus courses worth joining. */
export function exploreData(userId: string, limit = 36) {
  const { following, groups } = viewerGraph(userId);
  const rows = db
    .select()
    .from(schema.posts)
    .where(and(eq(schema.posts.status, "published"), inArray(schema.posts.visibility, ["public", "followers"])))
    .orderBy(sql`${schema.posts.createdAt} DESC`)
    .limit(400)
    .all()
    .filter((p) => canView(p, userId, following, groups));
  const views = loadPostViews(rows, userId);
  const now = Date.now();
  const score = (v: PostView) => v.counts.likes + 2 * v.counts.saves + 3 * v.counts.shares + 30 / (1 + (now - v.createdAt) / 86_400_000);
  // Popular first, but keep the grid visually varied: no more than 2 of the same type in a row.
  const sorted = views.sort((a, b) => score(b) - score(a));
  const grid: PostView[] = [];
  const pool = [...sorted];
  while (grid.length < limit && pool.length) {
    const lastTwo = grid.slice(-2).map((p) => p.type);
    const i = pool.findIndex((p) => !(lastTwo.length === 2 && lastTwo.every((t) => t === p.type)));
    grid.push(...pool.splice(i < 0 ? 0 : i, 1));
  }
  const mine = new Set(userCourseIds(userId));
  const courses = db
    .select()
    .from(schema.courses)
    .where(eq(schema.courses.visibility, "public"))
    .all()
    .map((c) => ({ id: c.id, name: c.name, code: c.code, emoji: c.emoji, color: c.color, subject: c.subject, enrolled: mine.has(c.id) }))
    .sort((a, b) => Number(a.enrolled) - Number(b.enrolled));
  return { posts: grid, courses };
}

/** Reels for the vertical player: the viewer's courses first, unseen before seen, then other public reels. */
export function reelsData(userId: string, limit = 30) {
  const { following, groups } = viewerGraph(userId);
  const mine = new Set(userCourseIds(userId));
  const rows = db
    .select()
    .from(schema.posts)
    .where(and(eq(schema.posts.type, "reel"), eq(schema.posts.status, "published")))
    .all()
    .filter((p) => canView(p, userId, following, groups));
  const seen = new Set(
    rows.length
      ? db
          .select({ postId: schema.interactions.postId })
          .from(schema.interactions)
          .where(and(eq(schema.interactions.userId, userId), inArray(schema.interactions.postId, rows.map((r) => r.id))))
          .all()
          .map((r) => r.postId)
      : [],
  );
  const rank = (p: (typeof rows)[number]) => (mine.has(p.courseId) ? 0 : 2) + (seen.has(p.id) ? 1 : 0);
  const ordered = rows.sort((a, b) => rank(a) - rank(b) || b.createdAt - a.createdAt).slice(0, limit);
  return loadPostViews(ordered, userId);
}
