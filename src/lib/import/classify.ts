import type { DocKind } from "@/lib/posts/schema";

/** File types the importer reads (same as the upload page, minus video). */
export const IMPORTABLE = new Set(["pdf", "pptx", "docx", "txt", "md", "png", "jpg", "jpeg", "webp"]);

/** Why a file type is skipped, with what to do instead. */
export const SKIP_HINTS: Record<string, string> = {
  ppt: "old PowerPoint format: open it and Save As .pptx (or export a PDF)",
  doc: "old Word format: open it and Save As .docx (or export a PDF)",
  one: "OneNote page: in OneNote use File → Export → PDF",
  onepkg: "OneNote notebook: in OneNote use File → Export → PDF",
  onetoc2: "OneNote index file: export the notebook as PDF instead",
  key: "Keynote: export as PDF or PPTX",
  pages: "Pages: export as PDF or DOCX",
  heic: "iPhone photo: convert to JPG",
  xlsx: "spreadsheets aren't supported",
  mp4: "videos aren't converted to study material",
  mov: "videos aren't converted to study material",
};

/** Course codes like "AOE 2054", "MATH4564", "ME-2004", "PHYS 2306". */
const COURSE_CODE = /\b([A-Z]{2,5})[\s_-]?(\d{4}|\d{3})\b/i;

export function courseCodeIn(text: string): string | null {
  const m = text.replace(/_/g, " ").match(COURSE_CODE); // "MATH4564_exam1" → "MATH4564 exam1"
  return m ? `${m[1].toUpperCase()} ${m[2]}` : null;
}

/**
 * Picks the course for a file from its path relative to the import root:
 * a course code in a folder name (closest first), then one in the file name,
 * then the top-level folder, then the import root's own name.
 */
export function courseFor(relPath: string, rootName: string, override?: string): string {
  if (override) return override;
  const parts = relPath.split(/[\\/]+/).filter(Boolean);
  const file = parts.pop() ?? "";
  for (const folder of [...parts].reverse()) {
    if (courseCodeIn(folder)) return folder.trim();
  }
  const fromFile = courseCodeIn(file.replace(/\.[^.]+$/, ""));
  if (fromFile) return fromFile;
  if (parts.length) return parts[0].trim();
  return rootName.trim() || "My notes";
}

/** Document type from the file and folder names (defaults to notes). */
export function kindFor(relPath: string): DocKind {
  const s = relPath.toLowerCase().replace(/[_-]+/g, " ");
  // Study guides first: "Exam Study Guide" is a study guide, not an exam.
  if (/\b(study guide|review sheet|review|formula sheet|cheat sheet)\b/.test(s)) return "study_guide";
  if (/\b(midterm|final|exam|quiz|practice test)\b/.test(s)) return "practice_exam";
  if (/\b(hw|homework|assignment|problem set|pset|ps)\s?\d*\b/.test(s)) return "homework";
  if (/\b(lecture|lec|slides?)\s?\d*\b/.test(s)) return "lecture";
  if (/\b(textbook|chapter|ch)\s?\d*\b/.test(s)) return "textbook";
  return "notes";
}

/**
 * Lecture slides, textbook pages and exams usually come from the instructor, so they are marked
 * instructor-provided: their posts can be kept private or shared with a study group, never made public.
 */
export function instructorProvidedFor(kind: DocKind): boolean {
  return kind === "lecture" || kind === "textbook" || kind === "practice_exam";
}

/** Office lock files, OS metadata and hidden files are never imported. */
export function isJunk(name: string): boolean {
  return name.startsWith(".") || name.startsWith("~$") || name === "Thumbs.db" || name === "desktop.ini" || name === "__MACOSX";
}
