/**
 * Bulk-imports a folder (or a single file, or a .zip) of your own notes into a Synapse account.
 * Everything stays on this computer: files are stored privately under DATA_DIR and turned into
 * DRAFT posts that nothing publishes until you review them in the app.
 *
 * Usage:
 *   npm run import -- --user nick2006 --path "C:\Users\you\Downloads\junior 2026"
 *   npm run import -- --user nick2006 --path notes.zip --course "AOE 2054"
 *
 * Options:
 *   --user <username>   account to import into (sign up in the app first)
 *   --path <dir|file|zip>
 *   --course <name>     put everything in this course (default: detected per file, see below)
 *   --engine <auto|offline|claude>   draft generator (default auto: Claude when a key is set)
 *   --no-drafts         import and index the documents only
 *   --dry-run           show what would be imported, change nothing
 *
 * Courses are detected from course codes in folder or file names ("AOE 2054/Lecture 3.pdf"),
 * else the top-level folder name. Re-running skips files that were already imported.
 */
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { IMPORTABLE, SKIP_HINTS, courseCodeIn, courseFor, instructorProvidedFor, isJunk, kindFor } from "../src/lib/import/classify";

interface Args {
  user?: string;
  path?: string;
  course?: string;
  engine: "auto" | "offline" | "claude";
  drafts: boolean;
  dryRun: boolean;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { engine: "auto", drafts: true, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = () => argv[++i];
    if (k === "--user") a.user = next();
    else if (k === "--path" || k === "--dir") a.path = next();
    else if (k === "--course") a.course = next();
    else if (k === "--engine") a.engine = next() as Args["engine"];
    else if (k === "--no-drafts") a.drafts = false;
    else if (k === "--dry-run") a.dryRun = true;
    else if (k === "--help" || k === "-h") {
      console.log(fs.readFileSync(__filename, "utf8").split("*/")[0]);
      process.exit(0);
    } else {
      console.error(`Unknown option ${k}. Run with --help.`);
      process.exit(1);
    }
  }
  return a;
}

interface Item {
  relPath: string;
  name: string;
  ext: string;
  size: number;
  read: () => Promise<Buffer>;
}

const MAX_BYTES = 25 * 1024 * 1024;
const extOfName = (n: string) => (n.includes(".") ? n.split(".").pop()!.toLowerCase() : "");

async function collect(target: string): Promise<{ items: Item[]; skipped: { relPath: string; why: string }[]; rootName: string }> {
  const items: Item[] = [];
  const skipped: { relPath: string; why: string }[] = [];
  const consider = (relPath: string, size: number, read: () => Promise<Buffer>) => {
    const name = relPath.split(/[\\/]/).pop()!;
    if (relPath.split(/[\\/]/).some(isJunk)) return;
    const ext = extOfName(name);
    if (!IMPORTABLE.has(ext)) {
      skipped.push({ relPath, why: SKIP_HINTS[ext] ?? `.${ext || "?"} files aren't supported` });
      return;
    }
    if (size === 0) return skipped.push({ relPath, why: "empty file" });
    if (size > MAX_BYTES) return skipped.push({ relPath, why: "larger than 25 MB: split it or export a smaller PDF" });
    items.push({ relPath, name, ext, size, read });
  };

  const addZip = async (buf: Buffer, prefix: string) => {
    const zip = await JSZip.loadAsync(buf);
    for (const entry of Object.values(zip.files)) {
      if (entry.dir) continue;
      const data = await entry.async("nodebuffer");
      consider(path.posix.join(prefix, entry.name), data.length, async () => data);
    }
  };

  const stat = fs.statSync(target);
  const rootName = path.basename(target).replace(/\.zip$/i, "");
  if (stat.isDirectory()) {
    const walk = async (dir: string) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (isJunk(ent.name)) continue;
        const full = path.join(dir, ent.name);
        const rel = path.relative(target, full);
        if (ent.isDirectory()) await walk(full);
        else if (extOfName(ent.name) === "zip") await addZip(fs.readFileSync(full), rel.replace(/\.zip$/i, ""));
        else consider(rel, fs.statSync(full).size, async () => fs.readFileSync(full));
      }
    };
    await walk(target);
  } else if (extOfName(target) === "zip") {
    await addZip(fs.readFileSync(target), "");
  } else {
    consider(path.basename(target), stat.size, async () => fs.readFileSync(target));
  }
  items.sort((a, b) => a.relPath.localeCompare(b.relPath, undefined, { numeric: true }));
  return { items, skipped, rootName };
}

const COLORS = ["#2563eb", "#7c3aed", "#db2777", "#ea580c", "#059669", "#0891b2", "#4f46e5", "#b45309"];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.user || !args.path) {
    console.error('Usage: npm run import -- --user <username> --path "<folder, file or .zip>"   (--help for options)');
    process.exit(1);
  }
  const target = path.resolve(args.path);
  if (!fs.existsSync(target)) {
    console.error(`Not found: ${target}`);
    process.exit(1);
  }

  const { items, skipped, rootName } = await collect(target);
  const plan = items.map((it) => {
    const kind = kindFor(it.relPath);
    return { ...it, course: courseFor(it.relPath, rootName, args.course), kind, instructor: instructorProvidedFor(kind) };
  });

  console.log(`\nFound ${items.length} importable file${items.length === 1 ? "" : "s"} in ${target}`);
  const byCourse = new Map<string, typeof plan>();
  for (const p of plan) byCourse.set(p.course, [...(byCourse.get(p.course) ?? []), p]);
  for (const [course, files] of byCourse) {
    console.log(`\n  ${course}`);
    for (const f of files) console.log(`    ${f.kind.padEnd(13)} ${f.relPath}${f.instructor ? "  (instructor material)" : ""}`);
  }
  if (skipped.length) {
    console.log(`\nSkipped ${skipped.length}:`);
    for (const s of skipped) console.log(`    ${s.relPath} — ${s.why}`);
  }
  if (args.dryRun || !items.length) {
    console.log(args.dryRun ? "\nDry run: nothing was changed." : "\nNothing to import.");
    return;
  }

  const { db, schema } = await import("../src/lib/db");
  const { and, eq, sql } = await import("drizzle-orm");
  const { saveUpload, mimeFor } = await import("../src/lib/storage");
  const { processDocument, createGenerationJob, runGenerationJob } = await import("../src/lib/services/generation");
  const { awardBadge } = await import("../src/lib/services/gamify");
  const { aiAvailable } = await import("../src/lib/ai/client");
  const { newId } = await import("../src/lib/api");

  const username = args.user.toLowerCase();
  const user = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (!user) {
    console.error(`\nNo account named "${username}". Sign up in the app with that username first (http://localhost:3000/signup), then run this again.`);
    process.exit(1);
  }
  if (args.engine === "claude" && !aiAvailable()) {
    console.error("\n--engine claude needs ANTHROPIC_API_KEY. Use --engine offline or leave it on auto.");
    process.exit(1);
  }
  const engine = args.engine === "offline" ? "offline" : aiAvailable() ? "claude" : "offline";
  if (args.drafts) console.log(`\nDrafts: ${engine === "claude" ? "Claude" : "offline generator (quotes your text; add ANTHROPIC_API_KEY for explanations and problems)"}`);

  // Find or create each course as a private workspace owned by the user.
  const courseIds = new Map<string, string>();
  for (const [name] of byCourse) {
    const existing = db
      .select({ id: schema.courses.id })
      .from(schema.courses)
      .where(and(eq(schema.courses.ownerId, user.id), sql`lower(${schema.courses.name}) = ${name.toLowerCase()}`))
      .get();
    if (existing) {
      courseIds.set(name, existing.id);
      continue;
    }
    const id = newId();
    const ownCount = db.select({ n: sql<number>`count(*)` }).from(schema.courses).where(eq(schema.courses.ownerId, user.id)).get()?.n ?? 0;
    db.transaction(() => {
      db.insert(schema.courses)
        .values({ id, ownerId: user.id, name: name.slice(0, 80), code: courseCodeIn(name) ?? "", emoji: "📘", color: COLORS[ownCount % COLORS.length], visibility: "private" })
        .run();
      db.insert(schema.enrollments).values({ userId: user.id, courseId: id }).onConflictDoNothing().run();
    });
    courseIds.set(name, id);
    console.log(`Created private course: ${name}`);
  }

  let imported = 0, drafted = 0, already = 0;
  const failures: { relPath: string; why: string }[] = [];
  for (const [i, p] of plan.entries()) {
    const tag = `[${i + 1}/${plan.length}] ${p.relPath}`;
    const courseId = courseIds.get(p.course)!;
    const dup = db
      .select({ id: schema.documents.id })
      .from(schema.documents)
      .where(and(eq(schema.documents.ownerId, user.id), eq(schema.documents.courseId, courseId), eq(schema.documents.filename, p.name), eq(schema.documents.size, p.size)))
      .get();
    if (dup) {
      already++;
      console.log(`${tag}: already imported, skipped`);
      continue;
    }
    try {
      const data = await p.read();
      const storageKey = await saveUpload(user.id, p.ext, data);
      const id = newId();
      db.insert(schema.documents)
        .values({
          id,
          ownerId: user.id,
          courseId,
          title: p.name.replace(/\.[^.]+$/, "").slice(0, 200),
          filename: p.name,
          mime: mimeFor(p.ext),
          size: p.size,
          storageKey,
          kind: p.kind,
          instructorProvided: p.instructor,
          status: "uploaded",
          visibility: "private",
        })
        .run();
      await processDocument(id);
      const doc = db.select().from(schema.documents).where(eq(schema.documents.id, id)).get()!;
      if (doc.status !== "extracted") {
        failures.push({ relPath: p.relPath, why: doc.error ?? "couldn't read any text" });
        console.log(`${tag}: couldn't read it (${doc.error ?? "no text"})`);
        continue;
      }
      imported++;
      if (!args.drafts) {
        console.log(`${tag}: ${doc.sectionCount} sections`);
        continue;
      }
      const jobId = createGenerationJob(user.id, id, engine);
      await runGenerationJob(jobId, { maxItems: 45 });
      const job = db.select().from(schema.generationJobs).where(eq(schema.generationJobs.id, jobId)).get()!;
      drafted += job.itemCount ?? 0;
      console.log(`${tag}: ${doc.sectionCount} sections → ${job.itemCount ?? 0} drafts${job.status === "failed" ? ` (${job.error})` : ""}`);
    } catch (e) {
      failures.push({ relPath: p.relPath, why: (e as Error).message });
      console.log(`${tag}: failed (${(e as Error).message})`);
    }
  }
  if (imported) awardBadge(user.id, "first_upload");

  console.log(`\nDone. Imported ${imported} document${imported === 1 ? "" : "s"}${args.drafts ? ` with ${drafted} draft posts` : ""}.${already ? ` ${already} already imported.` : ""}`);
  if (failures.length) {
    console.log(`Couldn't import ${failures.length}:`);
    for (const f of failures) console.log(`    ${f.relPath} — ${f.why}`);
  }
  console.log("Everything is private. Sign in as @" + username + " and open Create → your documents (or the bell icon) to review drafts; nothing is published until you choose.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
