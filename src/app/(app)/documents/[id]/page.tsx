import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, eq } from "drizzle-orm";
import { FileText, Download, ShieldCheck } from "lucide-react";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { getSections } from "@/lib/services/generation";
import { DOC_KIND_LABELS, type DocKind } from "@/lib/posts/schema";
import { ScrollToSection, DeleteDocument } from "@/components/study/DocumentActions";
import { TeX } from "@/components/ui/TeX";

/** Section text as written; lines that are a single "$$…$$" equation render as math. */
function SectionText({ text }: { text: string }) {
  const blocks: { math: boolean; text: string }[] = [];
  for (const line of text.split("\n")) {
    const m = line.trim().match(/^\$\$(.+)\$\$$/);
    const last = blocks[blocks.length - 1];
    if (m) blocks.push({ math: true, text: m[1] });
    else if (last && !last.math) last.text += "\n" + line;
    else blocks.push({ math: false, text: line });
  }
  return (
    <div className="text-[14px] leading-relaxed">
      {blocks.map((b, i) =>
        b.math ? <TeX key={i} tex={b.text} className="my-2" /> : <p key={i} className="whitespace-pre-wrap">{b.text}</p>,
      )}
    </div>
  );
}

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ at?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { at } = await searchParams;
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
  if (!doc || (doc.ownerId !== user.id && doc.visibility !== "public")) notFound();
  const course = db.select().from(schema.courses).where(eq(schema.courses.id, doc.courseId)).get();
  const sections = getSections(doc.id);
  const postCount =
    db
      .select({ n: count() })
      .from(schema.posts)
      .where(and(eq(schema.posts.sourceDocumentId, doc.id), eq(schema.posts.status, "published")))
      .get()?.n ?? 0;
  const isOwner = doc.ownerId === user.id;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <div className="flex items-start gap-3">
        <FileText className="mt-1 h-8 w-8 shrink-0 text-brand" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold">{doc.title}</h1>
          <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-fg-muted">
            {course && (
              <Link href={`/library/${course.id}`} className="hover:text-fg">
                {course.emoji} {course.name}
              </Link>
            )}
            <span>{DOC_KIND_LABELS[doc.kind as DocKind] ?? doc.kind}</span>
            <span>{sections.length} sections</span>
            <span>{postCount} published posts cite it</span>
            {doc.instructorProvided && <span className="font-semibold text-success">Instructor-provided</span>}
          </div>
        </div>
        {isOwner && (
          <div className="flex shrink-0 gap-2">
            {doc.storageKey && (
              <a href={`/api/documents/${doc.id}/file`} className="btn btn-secondary btn-sm" target="_blank" rel="noreferrer">
                <Download className="h-4 w-4" /> Original
              </a>
            )}
            <DeleteDocument id={doc.id} />
          </div>
        )}
      </div>
      {doc.extractionNote && <p className="mt-4 rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">{doc.extractionNote}</p>}
      {doc.status === "failed" && <p className="mt-4 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{doc.error}</p>}
      <p className="mt-4 flex items-center gap-1.5 text-xs text-fg-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-success" /> Posts link here so you can check every claim against the original text.
      </p>
      <div className="mt-6 space-y-3">
        {sections.map((s) => (
          <section
            key={s.id}
            id={`sec-${s.ordinal}`}
            data-locator={s.locator}
            className={`scroll-mt-20 rounded-2xl border p-4 ${at === s.locator ? "border-brand bg-brand-soft" : "border-line-soft"}`}
          >
            <div className="mb-1 flex items-baseline gap-2">
              <span className="text-xs font-bold text-brand">{s.locator}</span>
              {s.heading && <span className="text-sm font-bold">{s.heading}</span>}
            </div>
            <SectionText text={s.text} />
          </section>
        ))}
      </div>
      <ScrollToSection locator={at} />
    </div>
  );
}
