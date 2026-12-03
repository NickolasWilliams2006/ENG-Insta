import { z } from "zod";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { recordSeen } from "@/lib/services/learning";
import { bumpDaily } from "@/lib/services/gamify";

/** Batched engagement telemetry: impressions, dwell time, skips, reveals, shares. */
const body = z.object({
  events: z
    .array(
      z.object({
        postId: z.string().max(64),
        kind: z.enum(["impression", "dwell", "skip", "reveal", "hint", "open", "share"]),
        value: z.number().min(0).max(3_600_000).default(0),
        feedSession: z.string().max(64).optional(),
      }),
    )
    .max(100),
  tzOffset: z.number().int().min(-900).max(900).default(0),
  activeMs: z.number().int().min(0).max(600_000).default(0),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const { events, tzOffset, activeMs } = await parseBody(req, body);
  if (activeMs) bumpDaily(user.id, { activeMs }, Date.now(), tzOffset);
  if (!events.length) return { ok: true };
  const ids = [...new Set(events.map((e) => e.postId))];
  const posts = new Map(db.select().from(schema.posts).where(inArray(schema.posts.id, ids)).all().map((p) => [p.id, p]));
  const now = Date.now();
  const rows = events
    .filter((e) => posts.has(e.postId))
    .map((e) => ({ userId: user.id, postId: e.postId, kind: e.kind, value: e.value, feedSession: e.feedSession ?? null, createdAt: now }));
  if (rows.length) db.insert(schema.interactions).values(rows).run();
  for (const e of events) {
    const post = posts.get(e.postId);
    if (post && e.kind === "dwell" && e.value >= 2500) recordSeen(user.id, post, e.value, tzOffset, now);
    if (post && e.kind === "share") {
      db.update(schema.posts).set({ shareCount: post.shareCount + 1 }).where(inArray(schema.posts.id, [post.id])).run();
    }
  }
  return { ok: true };
});
