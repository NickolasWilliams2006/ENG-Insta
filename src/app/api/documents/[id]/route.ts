import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { getSections } from "@/lib/services/generation";
import { removeDocumentIndex } from "@/lib/search/fts";
import { deleteUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

function loadDoc(id: string, userId: string) {
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
  if (!doc) throw new ApiError(404, "Document not found");
  if (doc.ownerId !== userId && doc.visibility !== "public") throw new ApiError(404, "Document not found");
  return doc;
}

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const doc = loadDoc(id, user.id);
  return { document: doc, sections: getSections(doc.id) };
});

/** Deletes the document, its file, and its search index. Generated posts keep their text but lose the file link. */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const doc = loadDoc(id, user.id);
  if (doc.ownerId !== user.id) throw new ApiError(403, "Only the owner can delete this document");
  removeDocumentIndex(doc.id);
  db.update(schema.posts).set({ sourceSectionId: null }).where(eq(schema.posts.sourceDocumentId, doc.id)).run();
  db.delete(schema.documents).where(eq(schema.documents.id, doc.id)).run();
  if (doc.storageKey) await deleteUpload(doc.storageKey).catch(() => {});
  return { ok: true };
});
