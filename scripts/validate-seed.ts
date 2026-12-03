/**
 * Validates seed course content files.
 * Usage: npx tsx scripts/validate-seed.ts [courseKey ...]
 * With no args, validates every file in src/lib/seed/content/.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validatePayload, POST_TYPES, BLANK } from "../src/lib/posts/schema";
import type { SeedCourse } from "../src/lib/seed/types";
import { parse as mathParse } from "mathjs";

const dir = path.resolve("src/lib/seed/content");
const args = process.argv.slice(2);
const files = args.length
  ? args.map((a) => path.join(dir, `${a}.ts`))
  : fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts").map((f) => path.join(dir, f));

const KNOWN_AUTHORS = new Set([
  "synapse", "maya.codes", "dev_patel", "sofia.studies", "liam.k", "aisha.b", "noah.lift", "emma.r", "theo.w",
]);

let failures = 0;
function fail(msg: string) {
  failures++;
  console.error("  ✗ " + msg);
}

async function main() {
for (const file of files) {
  const mod = await import(pathToFileURL(file).href);
  const course: SeedCourse = mod.default ?? mod.course;
  console.log(`\n${course.name} (${path.basename(file)})`);
  const topicKeys = new Set(course.topics.map((t) => t.key));
  const docs = new Map(course.documents.map((d) => [d.key, d]));
  const counts: Record<string, number> = {};
  const titles = new Set<string>();
  course.posts.forEach((p, i) => {
    const where = `post #${i} "${p.title}"`;
    counts[p.type] = (counts[p.type] ?? 0) + 1;
    if (!POST_TYPES.includes(p.type)) fail(`${where}: unknown type ${p.type}`);
    if (!topicKeys.has(p.topic)) fail(`${where}: unknown topic ${p.topic}`);
    if (titles.has(p.title.toLowerCase())) fail(`${where}: duplicate title`);
    titles.add(p.title.toLowerCase());
    if (p.author && !KNOWN_AUTHORS.has(p.author)) fail(`${where}: unknown author ${p.author}`);
    const v = validatePayload(p.type, p.payload);
    if (!v.ok) fail(`${where}: ${v.error}`);
    if (p.type === "fillblank" && p.payload.text.split(BLANK).length !== 2) fail(`${where}: blank`);
    if (p.type === "challenge" && p.payload.options && p.payload.correctIndex === undefined)
      fail(`${where}: challenge with options needs correctIndex`);
    if (p.type === "diagram" && p.payload.kind === "plot") {
      for (const e of p.payload.expressions) {
        try {
          const f = mathParse(e.expr).compile();
          const y = f.evaluate({ x: (p.payload.xMin + p.payload.xMax) / 2.3 });
          if (typeof y !== "number" || Number.isNaN(y)) fail(`${where}: expr ${e.expr} not numeric`);
        } catch (err) {
          fail(`${where}: expr ${e.expr} does not parse: ${(err as Error).message}`);
        }
      }
    }
    if (p.source) {
      const d = docs.get(p.source.doc);
      if (!d) fail(`${where}: unknown doc ${p.source.doc}`);
      else {
        const sec = d.sections.find((s) => s.locator === p.source!.locator);
        if (!sec) fail(`${where}: unknown locator ${p.source.locator}`);
        else if (!sec.text.includes(p.source.excerpt))
          fail(`${where}: excerpt not verbatim in ${p.source.locator}: "${p.source.excerpt}"`);
      }
    }
  });
  console.log("  posts:", course.posts.length, JSON.stringify(counts));
  console.log("  with source:", course.posts.filter((p) => p.source).length,
    "| community:", course.posts.filter((p) => p.author && p.author !== "synapse").length);
}

if (failures) {
  console.error(`\n${failures} problem(s) found`);
  process.exit(1);
}
console.log("\nAll seed content valid ✓");
}
main();
