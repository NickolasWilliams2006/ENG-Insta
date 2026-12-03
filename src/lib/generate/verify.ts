/**
 * Source-grounding checks. Every AI-generated item must quote evidence from the
 * section it cites; we verify the quote really exists before trusting the item.
 */

export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[‘’“”]/g, "'")
    .replace(/[•\-–—*_`$\\{}^]/g, " ")
    .replace(/[^\p{L}\p{N}=+/().,' ]/gu, " ")
    .replace(/(^|\s)'+|'+(?=\s|$)/g, "$1") // quotation marks around a quote, not apostrophes inside words
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * True if `quote` appears in `source` (after normalization), or if at least 85% of
 * the quote's word 4-grams appear in order-insensitive form (tolerates small OCR /
 * formatting differences without accepting invented text).
 */
export function quoteAppearsIn(quote: string, source: string): boolean {
  const q = normalizeForMatch(quote);
  const s = normalizeForMatch(source);
  if (!q || q.length < 8) return false;
  if (s.includes(q)) return true;
  const words = q.split(" ");
  if (words.length < 6) return false;
  const grams = new Set<string>();
  const sWords = s.split(" ");
  for (let i = 0; i + 4 <= sWords.length; i++) grams.add(sWords.slice(i, i + 4).join(" "));
  let total = 0;
  let hit = 0;
  for (let i = 0; i + 4 <= words.length; i++) {
    total++;
    if (grams.has(words.slice(i, i + 4).join(" "))) hit++;
  }
  return total > 0 && hit / total >= 0.85;
}

/** Jaccard similarity of word sets — used to drop near-duplicate generated items. */
export function similarity(a: string, b: string): number {
  const A = new Set(normalizeForMatch(a).split(" ").filter((w) => w.length > 2));
  const B = new Set(normalizeForMatch(b).split(" ").filter((w) => w.length > 2));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}
