import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { userCourses } from "@/lib/services/home";
import { aiStatus } from "@/lib/ai/client";
import { UploadFlow } from "@/components/study/UploadFlow";

export const metadata = { title: "Create" };

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const courses = userCourses(user.id);
  const docs = db.select().from(schema.documents).where(eq(schema.documents.ownerId, user.id)).orderBy(desc(schema.documents.createdAt)).limit(20).all();
  const jobs = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.ownerId, user.id)).orderBy(desc(schema.generationJobs.createdAt)).limit(20).all();
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <div className="mb-6 flex gap-2">
        <span data-active className="chip">
          From a lecture or notes
        </span>
        <Link href="/create" className="chip">
          Write a post by hand
        </Link>
      </div>
      <UploadFlow
        ai={aiStatus()}
        defaultCourse={sp.course}
        courses={courses.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, mine: c.ownerId === user.id }))}
        documents={docs.map((d) => ({
          id: d.id,
          title: d.title,
          filename: d.filename,
          status: d.status,
          error: d.error,
          sectionCount: d.sectionCount,
          createdAt: d.createdAt,
          courseId: d.courseId,
          job: jobs.find((j) => j.documentId === d.id) ?? null,
        }))}
      />
    </div>
  );
}
