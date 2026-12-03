import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { BADGES } from "@/lib/gamification/badges";
import { LEVEL_LABELS } from "@/lib/learning/mastery";
import type { MasteryLevel } from "@/lib/db/schema";

export interface NotificationView {
  id: string;
  kind: string;
  read: boolean;
  createdAt: number;
  actor: { username: string; displayName: string; avatarHue: number; isOfficial: boolean } | null;
  text: string; // plain text after the actor's name (or the whole line when there's no actor)
  href: string | null;
  postTitle: string | null;
  following?: boolean;
}

/** Notifications with actors, post titles and a link resolved server-side. */
export function listNotifications(userId: string, limit = 60): NotificationView[] {
  const rows = db.select().from(schema.notifications).where(eq(schema.notifications.userId, userId)).orderBy(desc(schema.notifications.createdAt)).limit(limit).all();
  const actorIds = [...new Set(rows.map((r) => r.actorId).filter(Boolean) as string[])];
  const postIds = [...new Set(rows.map((r) => r.postId).filter(Boolean) as string[])];
  const topicIds = [...new Set(rows.map((r) => (r.data as { topicId?: string } | null)?.topicId).filter(Boolean) as string[])];
  const actors = new Map(
    (actorIds.length
      ? db
          .select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, avatarHue: schema.users.avatarHue, isOfficial: schema.users.isOfficial })
          .from(schema.users)
          .where(inArray(schema.users.id, actorIds))
          .all()
      : []
    ).map((u) => [u.id, u]),
  );
  const posts = new Map((postIds.length ? db.select({ id: schema.posts.id, title: schema.posts.title }).from(schema.posts).where(inArray(schema.posts.id, postIds)).all() : []).map((p) => [p.id, p.title]));
  const topics = new Map((topicIds.length ? db.select({ id: schema.topics.id, name: schema.topics.name, courseId: schema.topics.courseId }).from(schema.topics).where(inArray(schema.topics.id, topicIds)).all() : []).map((t) => [t.id, t]));
  const following = new Set(db.select({ id: schema.follows.followingId }).from(schema.follows).where(eq(schema.follows.followerId, userId)).all().map((r) => r.id));

  return rows.map((r) => {
    const d = (r.data ?? {}) as Record<string, unknown>;
    const actor = r.actorId ? actors.get(r.actorId) ?? null : null;
    const postTitle = r.postId ? posts.get(r.postId) ?? null : null;
    const post = r.postId ? `/post/${r.postId}` : null;
    let text = "";
    let href: string | null = post;
    switch (r.kind) {
      case "like":
        text = "liked your post.";
        break;
      case "comment":
        text = `commented: “${String(d.text ?? "")}”`;
        break;
      case "follow":
        text = "started following you.";
        href = actor ? `/profile/${actor.username}` : null;
        break;
      case "challenge":
        text = `challenged you${d.message ? `: “${String(d.message)}”` : " to a question."}`;
        href = r.postId ? `/post/${r.postId}?challenge=${String(d.challengeId ?? "")}` : null;
        break;
      case "challenge_result":
        text = d.correct ? "answered your challenge correctly." : "took your challenge and missed it.";
        break;
      case "group":
        text = `joined your study group ${String(d.groupName ?? "")}.`;
        href = d.groupId ? `/groups/${String(d.groupId)}` : null;
        break;
      case "generation":
        text = `${Number(d.count ?? 0)} drafts are ready to review from “${String(d.documentTitle ?? "your document")}”. Nothing is published until you choose.`;
        href = d.jobId ? `/drafts/${String(d.jobId)}` : null;
        break;
      case "badge": {
        const b = BADGES.find((x) => x.key === d.badge);
        text = b ? `You earned ${b.emoji} ${b.name} — ${b.description}` : "You earned a badge.";
        href = "/progress";
        break;
      }
      case "mastery": {
        const t = topics.get(String(d.topicId ?? ""));
        const level = LEVEL_LABELS[(d.level as MasteryLevel) ?? "learning"] ?? String(d.level);
        text = `${t?.name ?? "A topic"} is now ${level}.`;
        href = t ? `/library/${t.courseId}?topic=${t.id}` : "/progress";
        break;
      }
      default:
        text = "New activity.";
    }
    return {
      id: r.id,
      kind: r.kind,
      read: r.read,
      createdAt: r.createdAt,
      actor: actor ? { username: actor.username, displayName: actor.displayName, avatarHue: actor.avatarHue, isOfficial: actor.isOfficial } : null,
      text,
      href,
      postTitle,
      following: actor && r.kind === "follow" ? following.has(r.actorId!) : undefined,
    };
  });
}
