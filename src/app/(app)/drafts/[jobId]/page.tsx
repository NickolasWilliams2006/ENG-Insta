import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { DraftReview } from "@/components/study/DraftReview";

export const metadata = { title: "Review drafts" };

export default async function DraftsPage({ params }: { params: Promise<{ jobId: string }> }) {
  const user = await requireUser();
  const { jobId } = await params;
  const job = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.id, jobId)).get();
  if (!job || job.ownerId !== user.id) notFound();
  const doc = job.documentId ? db.select().from(schema.documents).where(eq(schema.documents.id, job.documentId)).get() : undefined;
  const topics = db.select({ id: schema.topics.id, name: schema.topics.name }).from(schema.topics).where(eq(schema.topics.courseId, job.courseId)).all();
  return (
    <div className="mx-auto max-w-[620px] px-0 py-4 sm:px-4 sm:py-8">
      <DraftReview jobId={jobId} documentTitle={doc?.title ?? "Document"} documentId={doc?.id ?? null} instructor={doc?.instructorProvided ?? false} topics={topics} defaultVisibility={user.settings.defaultVisibility} />
    </div>
  );
}
