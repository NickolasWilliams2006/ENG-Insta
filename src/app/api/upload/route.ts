import { after } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { route, ApiError, newId, rateLimit } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { loadOwnCourseOrEnrolled } from "@/lib/services/access";
import { ALLOWED_UPLOADS, MAX_UPLOAD_BYTES, extOf, mimeFor, sanitizeFilename, saveUpload } from "@/lib/storage";
import { DOC_KINDS } from "@/lib/posts/schema";
import { processDocument } from "@/lib/services/generation";
import { awardBadge } from "@/lib/services/gamify";

export const maxDuration = 300;

/** Uploads a study document (always private) and extracts its text. */
export const POST = route(async (req) => {
  const user = await requireApiUser();
  rateLimit(`upload:${user.id}`, 30, 60 * 60_000);
  const form = await req.formData().catch(() => {
    throw new ApiError(400, "Expected multipart form data");
  });
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose a file to upload");
  const courseId = String(form.get("courseId") ?? "");
  const kindRaw = String(form.get("kind") ?? "notes");
  const kind = (DOC_KINDS as readonly string[]).includes(kindRaw) ? kindRaw : "notes";
  const instructorProvided = form.get("instructorProvided") === "true";
  const filename = sanitizeFilename(file.name);
  const ext = extOf(filename);

  if (ext === "ppt" || ext === "doc") {
    throw new ApiError(400, `Legacy .${ext} files aren't supported. Save it as .${ext}x (File → Save As) or export a PDF.`);
  }
  if (!ALLOWED_UPLOADS[ext]) {
    throw new ApiError(400, `Unsupported file type .${ext || "?"}. Use PDF, PPTX, DOCX, TXT, MD, PNG, JPG, or WEBP.`);
  }
  if (ext === "mp4" || ext === "webm") {
    throw new ApiError(400, "Video uploads are attached to posts from the post composer, not converted to study material.");
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Files must be 25 MB or smaller");
  if (file.size === 0) throw new ApiError(400, "That file is empty");

  loadOwnCourseOrEnrolled(courseId, user.id);
  const data = Buffer.from(await file.arrayBuffer());
  const storageKey = await saveUpload(user.id, ext, data);
  const id = newId();
  const title = String(form.get("title") ?? "").trim().slice(0, 200) || filename.replace(/\.[^.]+$/, "");
  db.insert(schema.documents)
    .values({
      id,
      ownerId: user.id,
      courseId,
      title,
      filename,
      mime: mimeFor(ext),
      size: file.size,
      storageKey,
      kind,
      instructorProvided,
      status: "uploaded",
      visibility: "private",
    })
    .run();
  awardBadge(user.id, "first_upload");

  const isImage = ["png", "jpg", "jpeg", "webp"].includes(ext);
  if (isImage) {
    // Vision transcription can take a while — finish it after responding; the client polls.
    after(() => processDocument(id));
  } else {
    await processDocument(id);
  }
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get()!;
  return { document: doc };
});
