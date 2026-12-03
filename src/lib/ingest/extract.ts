import JSZip from "jszip";

/**
 * Text extraction with *locators* so every generated post can point back to the exact
 * page / slide / section it came from.
 */

export interface ExtractedSection {
  locator: string; // "Slide 4", "p. 2", "§ 3"
  heading: string;
  text: string;
}

export interface ExtractionResult {
  sections: ExtractedSection[];
  note?: string;
  needsVision?: boolean; // image uploads: text must come from an AI vision model
}

export class ExtractionError extends Error {}

export async function extractDocument(data: Buffer, ext: string): Promise<ExtractionResult> {
  switch (ext) {
    case "pdf":
      return extractPdf(data);
    case "pptx":
      return extractPptx(data);
    case "docx":
      return extractDocx(data);
    case "txt":
    case "md":
      return extractPlainText(data.toString("utf8"));
    case "png":
    case "jpg":
    case "jpeg":
    case "webp":
      return { sections: [], needsVision: true };
    case "ppt":
    case "doc":
      throw new ExtractionError(`Legacy .${ext} files aren't supported — please re-save as .${ext}x or PDF.`);
    default:
      throw new ExtractionError(`Unsupported file type: .${ext}`);
  }
}

export function cleanText(s: string): string {
  return s
    .replace(/\r/g, "")
    .replace(/[­]/g, "") // soft hyphens
    .replace(/(\w)-\n(\w)/g, "$1$2") // de-hyphenate line breaks
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function firstLineHeading(text: string, fallback: string): string {
  const line = text.split("\n").find((l) => l.trim().length > 2)?.trim() ?? "";
  return line.length > 0 && line.length <= 90 ? line : fallback;
}

// ---------------------------------------------------------------------------- PDF
async function extractPdf(data: Buffer): Promise<ExtractionResult> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(data), { verbosity: 0 }); // only text is needed; skip font warnings
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = (Array.isArray(text) ? text : [text]).map((t) => cleanText(t));
  const sections = pages
    .map((t, i) => ({ locator: `p. ${i + 1}`, heading: firstLineHeading(t, `Page ${i + 1}`), text: t }))
    .filter((s) => s.text.length > 20);
  const empty = pages.length - sections.length;
  if (!sections.length) {
    return {
      sections: [],
      needsVision: true,
      note: "This PDF has no extractable text (it may be scanned). An AI vision model is needed to read it.",
    };
  }
  return { sections, note: empty > 0 ? `${empty} page(s) had no extractable text (images or scans were skipped).` : undefined };
}

// --------------------------------------------------------------------------- PPTX
const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export function decodeXml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return XML_ENTITIES[e] ?? m;
  });
}

/** Extracts paragraphs from DrawingML (<a:p> with <a:t> runs). */
function drawingParagraphs(xml: string): string[] {
  const paras: string[] = [];
  for (const p of xml.split(/<\/a:p>/)) {
    const runs = [...p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXml(m[1]));
    const line = runs.join("").replace(/\s+/g, " ").trim();
    if (line) paras.push(line);
  }
  return paras;
}

async function extractPptx(data: Buffer): Promise<ExtractionResult> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new ExtractionError("This file isn't a valid .pptx presentation.");
  }
  const slideFiles = Object.keys(zip.files)
    .map((f) => f.match(/^ppt\/slides\/slide(\d+)\.xml$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ path: m[0], n: Number(m[1]) }))
    .sort((a, b) => a.n - b.n);
  if (!slideFiles.length) throw new ExtractionError("No slides found in this presentation.");

  // Respect the presentation's slide order when available (presentation.xml + rels).
  let ordered = slideFiles.map((s) => s.path);
  try {
    const pres = await zip.file("ppt/presentation.xml")?.async("string");
    const rels = await zip.file("ppt/_rels/presentation.xml.rels")?.async("string");
    if (pres && rels) {
      const relMap = new Map([...rels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
      const ids = [...pres.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)].map((m) => relMap.get(m[1]));
      const paths = ids.filter(Boolean).map((t) => "ppt/" + t!.replace(/^\/?ppt\//, "").replace(/^\.\.\//, ""));
      if (paths.length && paths.every((p) => zip.file(p))) ordered = paths;
    }
  } catch {
    /* fall back to numeric order */
  }

  const sections: ExtractedSection[] = [];
  let index = 0;
  for (const slidePath of ordered) {
    index++;
    const xml = (await zip.file(slidePath)?.async("string")) ?? "";
    // Title placeholder text, if present
    let title = "";
    const shapes = xml.split(/<\/p:sp>/);
    for (const sp of shapes) {
      if (/<p:ph[^>]*type="(title|ctrTitle)"/.test(sp)) {
        title = drawingParagraphs(sp).join(" ");
        break;
      }
    }
    const paras = drawingParagraphs(xml);
    const body = paras.filter((p) => p !== title);
    // Speaker notes often contain the real explanation.
    let notes = "";
    const relsPath = slidePath.replace("slides/", "slides/_rels/") + ".rels";
    const rels = await zip.file(relsPath)?.async("string");
    const notesTarget = rels?.match(/Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/)?.[1];
    if (notesTarget) {
      const nxml = (await zip.file(`ppt/notesSlides/${notesTarget}`)?.async("string")) ?? "";
      notes = drawingParagraphs(nxml)
        .filter((l) => !/^\d+$/.test(l))
        .join("\n");
    }
    const text = cleanText([body.map((b) => (b.length < 140 ? `• ${b}` : b)).join("\n"), notes ? `Speaker notes: ${notes}` : ""].filter(Boolean).join("\n"));
    if (!title && !text) continue;
    sections.push({ locator: `Slide ${index}`, heading: title || firstLineHeading(text, `Slide ${index}`), text: text || title });
  }
  return { sections };
}

// --------------------------------------------------------------------------- DOCX
function htmlToText(html: string): string {
  return decodeXml(
    html
      .replace(/<li[^>]*>/g, "\n• ")
      .replace(/<\/(p|h\d|li|tr|div)>/g, "\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<td[^>]*>/g, " | ")
      .replace(/<[^>]+>/g, ""),
  );
}

async function extractDocx(data: Buffer): Promise<ExtractionResult> {
  const mammoth = await import("mammoth");
  let html: string;
  try {
    html = (await mammoth.convertToHtml({ buffer: data })).value;
  } catch {
    throw new ExtractionError("This file isn't a valid .docx document.");
  }
  const parts = html.split(/(?=<h[1-3][^>]*>)/);
  const sections: ExtractedSection[] = [];
  let n = 0;
  for (const part of parts) {
    const heading = part.match(/^<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/)?.[1];
    const headingText = heading ? cleanText(htmlToText(heading)) : "";
    const body = cleanText(htmlToText(heading ? part.replace(/^<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/, "") : part));
    if (!body && !headingText) continue;
    if (!body) continue;
    for (const chunk of chunkWords(body, 450)) {
      n++;
      sections.push({ locator: `§ ${n}`, heading: headingText || firstLineHeading(chunk, `Section ${n}`), text: chunk });
    }
  }
  if (!sections.length) throw new ExtractionError("No text found in this document.");
  return { sections };
}

// ---------------------------------------------------------------------- Plain text
/** Splits a LaTeX display block into its equations at top-level \qquad / \quad separators. */
export function splitLatexEquations(tex: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "{") depth++;
    else if (ch === "}") depth = Math.max(0, depth - 1);
    if (depth === 0 && tex.startsWith("\\qquad", i)) {
      parts.push(cur);
      cur = "";
      i += 5;
      continue;
    }
    if (depth === 0 && tex.startsWith("\\quad", i) && !/[a-zA-Z]/.test(tex[i + 5] ?? "")) {
      parts.push(cur);
      cur = "";
      i += 4;
      continue;
    }
    cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim().replace(/^[,;]\s*/, "").replace(/[,;.]\s*$/, "").trim()).filter(Boolean);
}

function splitTableRow(line: string): string[] {
  const t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return t.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
}

/**
 * Turns Markdown structure into lines the generators read well, without changing any wording:
 * list items become "• " bullets, two-column table rows become "term: meaning", wider rows are
 * joined with " | ", each display-math block becomes one "$$…$$" line per equation, and
 * bold/code markers are dropped.
 */
export function normalizeMarkdown(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  const isRow = (l: string | undefined) => !!l && /^\s*\|.*\|\s*$/.test(l);
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const t = line.trim();
    if (/^```/.test(t)) continue;
    const single = t.match(/^\$\$(.+)\$\$$/);
    if (single) {
      for (const eq of splitLatexEquations(single[1])) out.push(`$$${eq}$$`);
      continue;
    }
    if (t.startsWith("$$")) {
      const buf = [t.slice(2)];
      while (++i < lines.length && !lines[i].trim().endsWith("$$")) buf.push(lines[i].trim());
      if (i < lines.length) buf.push(lines[i].trim().replace(/\$\$$/, ""));
      for (const eq of splitLatexEquations(buf.join(" ").trim())) out.push(`$$${eq}$$`);
      continue;
    }
    if (isRow(line)) {
      const rows: string[][] = [];
      while (isRow(lines[i])) rows.push(splitTableRow(lines[i++]));
      i--;
      const isSep = (r: string[]) => r.every((c) => c === "" || /^:?-{3,}:?$/.test(c));
      const body = rows.length >= 2 && isSep(rows[1]) ? rows.slice(2) : rows.filter((r) => !isSep(r));
      for (const cells of body) {
        if (cells.every((c) => !c)) continue;
        out.push(cells.length === 2 && cells[0] && cells[1] ? `${cells[0]}: ${cells[1]}` : cells.filter(Boolean).join(" | "));
      }
      out.push("");
      continue;
    }
    line = line
      .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "• ")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/__(.+?)__/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/^\*([^*]+)\*$/, "$1");
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function extractPlainText(raw: string): ExtractionResult {
  const text = normalizeMarkdown(cleanText(raw));
  if (!text) throw new ExtractionError("The file is empty.");
  const blocks = text.split(/\n(?=#{1,3} )/);
  const sections: ExtractedSection[] = [];
  let n = 0;
  for (const block of blocks) {
    const m = block.match(/^#{1,3} (.+)\n?([\s\S]*)$/);
    const heading = m ? m[1].trim() : "";
    const body = (m ? m[2] : block).trim();
    if (!body) continue;
    for (const chunk of chunkWords(body, 350)) {
      n++;
      sections.push({ locator: `§ ${n}`, heading: heading || firstLineHeading(chunk, `Section ${n}`), text: chunk });
    }
  }
  return { sections };
}

/** Splits long text on paragraph boundaries into chunks of roughly `maxWords`. */
export function chunkWords(text: string, maxWords: number): string[] {
  const paras = text.split(/\n{2,}|\n(?=• )/);
  const out: string[] = [];
  let cur: string[] = [];
  let count = 0;
  for (const p of paras) {
    const w = p.split(/\s+/).length;
    if (count + w > maxWords && cur.length) {
      out.push(cur.join("\n"));
      cur = [];
      count = 0;
    }
    cur.push(p);
    count += w;
  }
  if (cur.length) out.push(cur.join("\n"));
  return out;
}
