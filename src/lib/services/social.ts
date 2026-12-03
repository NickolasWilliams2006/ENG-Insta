import "server-only";
import { and, count, desc, eq, gte, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { MasteryLevel } from "@/lib/db/schema";
import { canView, loadPostViews, viewerGraph } from "@/lib/posts/view";
import { levelFromXp } from "@/lib/gamification/xp";
import { userCourseIds } from "@/lib/recommender";

const userMini = {
  id: schema.users.id,
  username: schema.users.username,
  displayName: schema.users.displayName,
  avatarHue: schema.users.avatarHue,
  isOfficial: schema.users.isOfficial,
};

/** Public profile: visible posts, follower counts, level, badges, decks; saved posts for the owner only. */
export function getProfile(viewerId: string, username: string) {
  const user = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (!user) return null;
  const self = user.id === viewerId;
  const { following, groups } = viewerGraph(viewerId);
  const authored = db
    .select()
    .from(schema.posts)
    .where(and(eq(schema.posts.authorId, user.id), eq(schema.posts.status, "published")))
    .orderBy(desc(schema.posts.createdAt))
    .limit(300)
    .all()
    .filter((p) => canView(p, viewerId, following, groups));
  const followers = db.select({ n: count() }).from(schema.follows).where(eq(schema.follows.followingId, user.id)).get()?.n ?? 0;
  const followingCount = db.select({ n: count() }).from(schema.follows).where(eq(schema.follows.followerId, user.id)).get()?.n ?? 0;
  const isFollowing = !self && !!db.select().from(schema.follows).where(and(eq(schema.follows.followerId, viewerId), eq(schema.follows.followingId, user.id))).get();
  const remembered =
    db
      .select({ n: count() })
      .from(schema.topicMastery)
      .where(and(eq(schema.topicMastery.userId, user.id), inArray(schema.topicMastery.level, ["retained", "mastered"])))
      .get()?.n ?? 0;
  const badges = db.select().from(schema.userBadges).where(eq(schema.userBadges.userId, user.id)).orderBy(desc(schema.userBadges.earnedAt)).all();
  const decks = db
    .select()
    .from(schema.decks)
    .where(self ? eq(schema.decks.ownerId, user.id) : and(eq(schema.decks.ownerId, user.id), eq(schema.decks.visibility, "public")))
    .all();
  const deckCounts = new Map(
    (decks.length
      ? db.select({ deckId: schema.deckItems.deckId, n: count() }).from(schema.deckItems).where(inArray(schema.deckItems.deckId, decks.map((d) => d.id))).groupBy(schema.deckItems.deckId).all()
      : []
    ).map((r) => [r.deckId, r.n]),
  );
  let saved: ReturnType<typeof loadPostViews> = [];
  if (self) {
    const ids = db.select({ id: schema.saves.postId }).from(schema.saves).where(eq(schema.saves.userId, user.id)).orderBy(desc(schema.saves.createdAt)).limit(120).all().map((r) => r.id);
    const rows = ids.length ? db.select().from(schema.posts).where(inArray(schema.posts.id, ids)).all() : [];
    saved = loadPostViews(
      rows.filter((p) => p.status === "published" && canView(p, viewerId, following, groups)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
      viewerId,
    );
  }
  return {
    self,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      school: user.school,
      avatarHue: user.avatarHue,
      isOfficial: user.isOfficial,
    },
    level: levelFromXp(user.xpTotal).level,
    streak: user.streakCurrent,
    bestStreak: user.streakBest,
    counts: { posts: authored.length, followers, following: followingCount, remembered },
    isFollowing,
    posts: loadPostViews(authored.slice(0, 60), viewerId),
    saved,
    badges: badges.map((b) => b.badge),
    decks: decks.map((d) => ({ id: d.id, title: d.title, description: d.description, visibility: d.visibility, items: deckCounts.get(d.id) ?? 0 })),
  };
}

/** Course workspace: topics with the viewer's mastery, documents (owner's own), posts (optionally one topic). */
export function getCourseLibrary(viewerId: string, courseId: string, topicId?: string | null) {
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, courseId)).get();
  if (!course || (course.visibility !== "public" && course.ownerId !== viewerId)) return null;
  const enrolled = userCourseIds(viewerId).includes(courseId);
  const topics = db.select().from(schema.topics).where(eq(schema.topics.courseId, courseId)).orderBy(schema.topics.createdAt).all();
  const mastery = new Map(
    db
      .select()
      .from(schema.topicMastery)
      .where(and(eq(schema.topicMastery.userId, viewerId), topics.length ? inArray(schema.topicMastery.topicId, topics.map((t) => t.id)) : sql`0`))
      .all()
      .map((m) => [m.topicId, m]),
  );
  const { following, groups } = viewerGraph(viewerId);
  const where = [eq(schema.posts.courseId, courseId), eq(schema.posts.status, "published")];
  if (topicId) where.push(eq(schema.posts.topicId, topicId));
  const posts = db
    .select()
    .from(schema.posts)
    .where(and(...where))
    .orderBy(desc(schema.posts.createdAt))
    .limit(400)
    .all()
    .filter((p) => canView(p, viewerId, following, groups));
  const postCounts = new Map<string, number>();
  for (const p of db.select({ topicId: schema.posts.topicId }).from(schema.posts).where(and(eq(schema.posts.courseId, courseId), eq(schema.posts.status, "published"))).all()) {
    if (p.topicId) postCounts.set(p.topicId, (postCounts.get(p.topicId) ?? 0) + 1);
  }
  const documents = db
    .select({ id: schema.documents.id, title: schema.documents.title, kind: schema.documents.kind, status: schema.documents.status, createdAt: schema.documents.createdAt })
    .from(schema.documents)
    .where(and(eq(schema.documents.courseId, courseId), eq(schema.documents.ownerId, viewerId)))
    .orderBy(desc(schema.documents.createdAt))
    .all();
  const members = db.select({ n: count() }).from(schema.enrollments).where(and(eq(schema.enrollments.courseId, courseId), eq(schema.enrollments.active, true))).get()?.n ?? 0;
  const owner = db.select(userMini).from(schema.users).where(eq(schema.users.id, course.ownerId)).get() ?? null;
  return {
    course: { id: course.id, name: course.name, code: course.code, subject: course.subject, emoji: course.emoji, color: course.color, description: course.description, visibility: course.visibility },
    owner,
    isOwner: course.ownerId === viewerId,
    enrolled,
    members,
    topics: topics.map((t) => {
      const m = mastery.get(t.id);
      return { id: t.id, name: t.name, description: t.description, level: ((m?.level as MasteryLevel) ?? "new") as MasteryLevel, accuracy: m?.recentAccuracy ?? 0, attempts: m?.attemptCount ?? 0, posts: postCounts.get(t.id) ?? 0 };
    }),
    activeTopic: topicId ? topics.find((t) => t.id === topicId) ?? null : null,
    posts: loadPostViews(posts.slice(0, 90), viewerId),
    documents,
  };
}

export function listMyGroups(userId: string) {
  const rows = db
    .select({ group: schema.studyGroups, role: schema.groupMembers.role })
    .from(schema.groupMembers)
    .innerJoin(schema.studyGroups, eq(schema.studyGroups.id, schema.groupMembers.groupId))
    .where(eq(schema.groupMembers.userId, userId))
    .all();
  const ids = rows.map((r) => r.group.id);
  const sizes = new Map(
    (ids.length ? db.select({ groupId: schema.groupMembers.groupId, n: count() }).from(schema.groupMembers).where(inArray(schema.groupMembers.groupId, ids)).groupBy(schema.groupMembers.groupId).all() : []).map((r) => [
      r.groupId,
      r.n,
    ]),
  );
  return rows.map((r) => ({ id: r.group.id, name: r.group.name, emoji: r.group.emoji, description: r.group.description, role: r.role, members: sizes.get(r.group.id) ?? 1 }));
}

/** A study group page — members only. */
export function getGroup(userId: string, groupId: string) {
  const group = db.select().from(schema.studyGroups).where(eq(schema.studyGroups.id, groupId)).get();
  if (!group) return null;
  const me = db.select().from(schema.groupMembers).where(and(eq(schema.groupMembers.groupId, groupId), eq(schema.groupMembers.userId, userId))).get();
  if (!me) return null;
  const members = db
    .select({ ...userMini, role: schema.groupMembers.role, xpTotal: schema.users.xpTotal })
    .from(schema.groupMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.groupMembers.userId))
    .where(eq(schema.groupMembers.groupId, groupId))
    .all();
  const weekAgo = Date.now() - 7 * 86_400_000;
  const weekly = new Map(
    db
      .select({ userId: schema.xpEvents.userId, xp: sql<number>`sum(${schema.xpEvents.amount})` })
      .from(schema.xpEvents)
      .where(and(inArray(schema.xpEvents.userId, members.map((m) => m.id)), gte(schema.xpEvents.createdAt, weekAgo)))
      .groupBy(schema.xpEvents.userId)
      .all()
      .map((r) => [r.userId, r.xp]),
  );
  const posts = db
    .select()
    .from(schema.posts)
    .where(and(eq(schema.posts.groupId, groupId), eq(schema.posts.status, "published")))
    .orderBy(desc(schema.posts.createdAt))
    .limit(60)
    .all();
  const decks = db.select().from(schema.decks).where(eq(schema.decks.groupId, groupId)).all();
  return {
    group: { id: group.id, name: group.name, emoji: group.emoji, description: group.description, inviteCode: group.inviteCode, courseId: group.courseId },
    role: me.role,
    members: members.map((m) => ({ ...m, weeklyXp: weekly.get(m.id) ?? 0 })).sort((a, b) => b.weeklyXp - a.weeklyXp),
    posts: loadPostViews(posts, userId),
    decks: decks.map((d) => ({ id: d.id, title: d.title, description: d.description })),
  };
}

/** Deck viewer: owner, public, or group-member decks. */
export function getDeck(userId: string, deckId: string) {
  const deck = db.select().from(schema.decks).where(eq(schema.decks.id, deckId)).get();
  if (!deck) return null;
  const { following, groups } = viewerGraph(userId);
  const allowed = deck.ownerId === userId || deck.visibility === "public" || (deck.visibility === "group" && !!deck.groupId && groups.has(deck.groupId));
  if (!allowed) return null;
  const ids = db.select({ id: schema.deckItems.postId }).from(schema.deckItems).where(eq(schema.deckItems.deckId, deckId)).orderBy(schema.deckItems.createdAt).all().map((r) => r.id);
  const rows = ids.length ? db.select().from(schema.posts).where(inArray(schema.posts.id, ids)).all() : [];
  const owner = db.select(userMini).from(schema.users).where(eq(schema.users.id, deck.ownerId)).get();
  return {
    deck: { id: deck.id, title: deck.title, description: deck.description, visibility: deck.visibility },
    owner,
    isOwner: deck.ownerId === userId,
    posts: loadPostViews(rows.filter((p) => p.status === "published" && canView(p, userId, following, groups)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)), userId),
  };
}

/**
 * Weekly leaderboard. XP comes from correct recall, retention milestones and daily goals — reading time earns
 * almost nothing — so the board rewards remembering. "Remembered" counts topics at Retained or Mastered.
 */
export function leaderboard(userId: string, scope: "friends" | "global", days = 7) {
  const since = Date.now() - days * 86_400_000;
  let ids: string[] | null = null;
  if (scope === "friends") {
    ids = [userId, ...db.select({ id: schema.follows.followingId }).from(schema.follows).where(eq(schema.follows.followerId, userId)).all().map((r) => r.id)];
  }
  const xpRows = db
    .select({ userId: schema.xpEvents.userId, xp: sql<number>`sum(${schema.xpEvents.amount})`, retention: sql<number>`sum(case when ${schema.xpEvents.reason} like 'topic %' or ${schema.xpEvents.reason} like '%review%' then ${schema.xpEvents.amount} else 0 end)` })
    .from(schema.xpEvents)
    .where(and(gte(schema.xpEvents.createdAt, since), ids ? inArray(schema.xpEvents.userId, ids) : sql`1`))
    .groupBy(schema.xpEvents.userId)
    .all();
  const userIds = [...new Set([...(ids ?? []), ...xpRows.map((r) => r.userId)])];
  const users = userIds.length
    ? db
        .select({ ...userMini, streak: schema.users.streakCurrent })
        .from(schema.users)
        .where(and(inArray(schema.users.id, userIds), or(eq(schema.users.isOfficial, false), eq(schema.users.id, userId))))
        .all()
    : [];
  const remembered = new Map(
    (userIds.length
      ? db
          .select({ userId: schema.topicMastery.userId, n: count() })
          .from(schema.topicMastery)
          .where(and(inArray(schema.topicMastery.userId, userIds), inArray(schema.topicMastery.level, ["retained", "mastered"])))
          .groupBy(schema.topicMastery.userId)
          .all()
      : []
    ).map((r) => [r.userId, r.n]),
  );
  const xp = new Map(xpRows.map((r) => [r.userId, r]));
  return users
    .map((u) => ({ ...u, weeklyXp: xp.get(u.id)?.xp ?? 0, remembered: remembered.get(u.id) ?? 0, me: u.id === userId }))
    .sort((a, b) => b.weeklyXp - a.weeklyXp || b.remembered - a.remembered)
    .slice(0, 50)
    .map((u, i) => ({ ...u, rank: i + 1 }));
}
