import "server-only";
import { sqlite } from "@/lib/db";

/**
 * Full-text retrieval (SQLite FTS5, BM25 ranking) over document sections and posts.
 * This powers grounded answers in the study assistant, explore search, and
 * selecting source passages for practice exams.
 * (A vector index can be layered on later — see docs/ARCHITECTURE.md.)
 */

const STOP = new Set(
  "a an the of and or to in on for with is are was were be by as at it this that from what how why which who when where do does can i you me my explain about".split(" "),
);

/** Turns free text into a safe FTS5 query: OR of quoted terms, prefix match on the last. */
export function ftsQuery(input: string): string | null {
  const terms = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .slice(0, 12);
  if (!terms.length) return null;
  return terms.map((t, i) => `"${t}"${i === terms.length - 1 && t.length > 2 ? "*" : ""}`).join(" OR ");
}

export function indexSections(
  doc: { id: string; ownerId: string; courseId: string },
  sections: { id: string; heading: string; text: string }[],
) {
  const del = sqlite.prepare("DELETE FROM section_fts WHERE document_id = ?");
  const ins = sqlite.prepare(
    "INSERT INTO section_fts (heading, text, section_id, document_id, owner_id, course_id) VALUES (?, ?, ?, ?, ?, ?)",
  );
  sqlite.transaction(() => {
    del.run(doc.id);
    for (const s of sections) ins.run(s.heading, s.text, s.id, doc.id, doc.ownerId, doc.courseId);
  })();
}

export function removeDocumentIndex(documentId: string) {
  sqlite.prepare("DELETE FROM section_fts WHERE document_id = ?").run(documentId);
}

export interface SectionHit {
  sectionId: string;
  documentId: string;
  courseId: string;
  heading: string;
  snippet: string;
  rank: number;
}

/** Searches the user's own documents (plus sample-library documents of enrolled courses). */
export function searchSections(
  query: string,
  opts: { ownerIds: string[]; courseIds?: string[]; limit?: number },
): SectionHit[] {
  const q = ftsQuery(query);
  if (!q || !opts.ownerIds.length) return [];
  const params: unknown[] = [q, ...opts.ownerIds];
  let where = `section_fts MATCH ? AND owner_id IN (${opts.ownerIds.map(() => "?").join(",")})`;
  if (opts.courseIds?.length) {
    where += ` AND course_id IN (${opts.courseIds.map(() => "?").join(",")})`;
    params.push(...opts.courseIds);
  }
  params.push(opts.limit ?? 6);
  try {
    return sqlite
      .prepare(
        `SELECT section_id AS sectionId, document_id AS documentId, course_id AS courseId, heading,
                snippet(section_fts, 1, '«', '»', ' … ', 24) AS snippet, bm25(section_fts, 2.0, 1.0) AS rank
         FROM section_fts WHERE ${where} ORDER BY rank LIMIT ?`,
      )
      .all(...params) as SectionHit[];
  } catch {
    return [];
  }
}

export function indexPost(post: { id: string; title: string; body: string }) {
  sqlite.transaction(() => {
    sqlite.prepare("DELETE FROM post_fts WHERE post_id = ?").run(post.id);
    sqlite.prepare("INSERT INTO post_fts (title, body, post_id) VALUES (?, ?, ?)").run(post.title, post.body, post.id);
  })();
}

export function removePostIndex(postId: string) {
  sqlite.prepare("DELETE FROM post_fts WHERE post_id = ?").run(postId);
}

export function searchPostIds(query: string, limit = 60): string[] {
  const q = ftsQuery(query);
  if (!q) return [];
  try {
    return (
      sqlite
        .prepare("SELECT post_id AS id FROM post_fts WHERE post_fts MATCH ? ORDER BY bm25(post_fts, 3.0, 1.0) LIMIT ?")
        .all(q, limit) as { id: string }[]
    ).map((r) => r.id);
  } catch {
    return [];
  }
}
