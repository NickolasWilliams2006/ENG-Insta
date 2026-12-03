import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, parseBody, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadViewablePost } from "@/lib/services/access";

const body = z.object({ postId: z.string(), on: z.boolean() });
type Ctx = { params: Promise<{ id: string }> };

/** Adds or removes a post from a deck you own. */
export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const deck = db.select().from(schema.decks).where(and(eq(schema.decks.id, id), eq(schema.decks.ownerId, user.id))).get();
  if (!deck) throw new ApiError(404, "Deck not found");
  const { postId, on } = await parseBody(req, body);
  loadViewablePost(postId, user.id);
  if (on) db.insert(schema.deckItems).values({ deckId: id, postId }).onConflictDoNothing().run();
  else db.delete(schema.deckItems).where(and(eq(schema.deckItems.deckId, id), eq(schema.deckItems.postId, postId))).run();
  return { ok: true };
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  db.delete(schema.decks).where(and(eq(schema.decks.id, id), eq(schema.decks.ownerId, user.id))).run();
  return { ok: true };
});
