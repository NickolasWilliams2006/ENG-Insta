import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireApiUser } from "@/lib/auth/session";
import { readUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

/** Streams the original uploaded file back to its owner only. */
export async function GET(_req: Request, { params }: Ctx) {
  let user;
  try {
    user = await requireApiUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
  const { id } = await params;
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
  if (!doc || doc.ownerId !== user.id || !doc.storageKey) return new Response("Not found", { status: 404 });
  const data = await readUpload(doc.storageKey);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mime,
      "Content-Disposition": `inline; filename="${doc.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
