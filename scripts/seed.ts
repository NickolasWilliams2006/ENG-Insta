/**
 * Seeds the database with the curated sample library, sample students, a social graph,
 * exams, and ~18 days of *simulated* study history for the demo account — produced by
 * running the real recommender + spaced-repetition engine day by day.
 *
 * Usage: npm run seed            (no-op if already seeded)
 *        npm run seed -- --reset (wipes data/ and re-seeds)
 */
import fs from "node:fs";
import path from "node:path";

const reset = process.argv.includes("--reset");
const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
if (reset) {
  for (const f of ["synapse.db", "synapse.db-wal", "synapse.db-shm"]) fs.rmSync(path.join(dataDir, f), { force: true });
  fs.rmSync(path.join(dataDir, "uploads"), { recursive: true, force: true });
  console.log("Reset data directory");
}

async function main() {
  const { db, schema } = await import("../src/lib/db");
  const { eq, and } = await import("drizzle-orm");
  const { hashPassword } = await import("../src/lib/auth/password");
  const { SEED_COURSES } = await import("../src/lib/seed/content");
  const { OFFICIAL, SAMPLE_STUDENTS, DEMO_USER, SAMPLE_COMMENTS } = await import("../src/lib/seed/users");
  const { DEFAULT_SETTINGS } = await import("../src/lib/db/schema");
  const { createPost, toggleLike, toggleSave } = await import("../src/lib/services/posts");
  const { indexSections } = await import("../src/lib/search/fts");
  const { recordAttempt, recordSeen } = await import("../src/lib/services/learning");
  const { getFeedPage } = await import("../src/lib/recommender");
  const { QUESTION_TYPES } = await import("../src/lib/posts/schema");
  const { notify } = await import("../src/lib/services/gamify");
  const { mulberry32 } = await import("../src/lib/recommender/score");
  const { dayKey } = await import("../src/lib/gamification/xp");

  const already = db.select().from(schema.users).limit(1).all();
  if (already.length) {
    console.log("Database already seeded. Use `npm run seed -- --reset` to start over.");
    return;
  }

  const rand = mulberry32(42);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const DAY = 86_400_000;
  const NOW = Date.now();
  const id = () => crypto.randomUUID();

  // ---- Users --------------------------------------------------------------------
  const randomPw = await hashPassword(crypto.randomUUID());
  const officialId = id();
  db.insert(schema.users)
    .values({
      id: officialId,
      email: "official@synapse.app",
      username: OFFICIAL.username,
      displayName: OFFICIAL.displayName,
      passwordHash: randomPw,
      bio: OFFICIAL.bio,
      avatarHue: OFFICIAL.hue,
      isOfficial: true,
      isSample: true,
      settings: DEFAULT_SETTINGS,
      createdAt: NOW - 60 * DAY,
    })
    .run();
  const userIds = new Map<string, string>([[OFFICIAL.username, officialId]]);
  for (const s of SAMPLE_STUDENTS) {
    const uid = id();
    userIds.set(s.username, uid);
    db.insert(schema.users)
      .values({
        id: uid,
        email: `${s.username.replace(/[^\w]/g, "")}@example.edu`,
        username: s.username,
        displayName: s.displayName,
        passwordHash: randomPw,
        bio: s.bio,
        school: s.school,
        avatarHue: s.hue,
        isSample: true,
        settings: DEFAULT_SETTINGS,
        createdAt: NOW - (30 + Math.floor(rand() * 30)) * DAY,
      })
      .run();
  }
  const demoId = id();
  db.insert(schema.users)
    .values({
      id: demoId,
      email: DEMO_USER.email,
      username: DEMO_USER.username,
      displayName: DEMO_USER.displayName,
      passwordHash: await hashPassword(DEMO_USER.password),
      bio: DEMO_USER.bio,
      school: DEMO_USER.school,
      avatarHue: DEMO_USER.hue,
      settings: DEFAULT_SETTINGS,
      createdAt: NOW - 20 * DAY,
    })
    .run();
  userIds.set(DEMO_USER.username, demoId);
  console.log(`Users: ${userIds.size}`);

  // ---- Courses, topics, documents, posts -----------------------------------------
  const courseIds = new Map<string, string>();
  const topicIds = new Map<string, string>(); // `${course}:${topic}`
  const postsByCourse = new Map<string, string[]>();
  let postCount = 0;
  for (const c of SEED_COURSES) {
    const cid = id();
    courseIds.set(c.key, cid);
    db.insert(schema.courses)
      .values({ id: cid, ownerId: officialId, name: c.name, code: c.code, subject: c.subject, color: c.color, emoji: c.emoji, description: c.description, visibility: "public", createdAt: NOW - 60 * DAY })
      .run();
    for (const t of c.topics) {
      const tid = id();
      topicIds.set(`${c.key}:${t.key}`, tid);
      db.insert(schema.topics).values({ id: tid, courseId: cid, name: t.name, slug: t.key, description: t.description }).run();
    }
    const sectionIdx = new Map<string, { docId: string; sectionId: string }>();
    for (const d of c.documents) {
      const docId = id();
      const sections = d.sections.map((s, i) => ({ id: id(), documentId: docId, ordinal: i, locator: s.locator, heading: s.heading, text: s.text }));
      db.insert(schema.documents)
        .values({
          id: docId,
          ownerId: officialId,
          courseId: cid,
          title: d.title,
          filename: d.filename,
          mime: "text/plain",
          kind: d.kind,
          instructorProvided: !!d.instructorProvided,
          status: "extracted",
          sectionCount: sections.length,
          charCount: sections.reduce((a, s) => a + s.text.length, 0),
          visibility: "public",
          createdAt: NOW - 45 * DAY,
        })
        .run();
      db.insert(schema.docSections).values(sections).run();
      indexSections({ id: docId, ownerId: officialId, courseId: cid }, sections);
      sections.forEach((s) => sectionIdx.set(`${d.key}:${s.locator}`, { docId, sectionId: s.id }));
    }
    const ids: string[] = [];
    c.posts.forEach((p, i) => {
      const src = p.source ? sectionIdx.get(`${p.source.doc}:${p.source.locator}`) : undefined;
      const authorId = userIds.get(p.author ?? OFFICIAL.username) ?? officialId;
      const pid = createPost({
        authorId,
        courseId: cid,
        topicId: topicIds.get(`${c.key}:${p.topic}`) ?? null,
        type: p.type,
        title: p.title,
        caption: p.caption,
        payload: p.payload,
        difficulty: p.difficulty,
        tags: p.tags,
        status: "published",
        visibility: "public",
        origin: p.author ? "user" : "sample",
        sourceDocumentId: src?.docId ?? null,
        sourceSectionId: src?.sectionId ?? null,
        sourceLocator: p.source?.locator ?? null,
        sourceExcerpt: p.source?.excerpt ?? null,
        sourceVerified: !!src,
        createdAt: NOW - (40 - Math.floor((i / c.posts.length) * 38)) * DAY - Math.floor(rand() * DAY),
      });
      ids.push(pid);
      postCount++;
    });
    postsByCourse.set(c.key, ids);
  }
  console.log(`Courses: ${courseIds.size}, posts: ${postCount}`);

  // ---- Enrollments & follows --------------------------------------------------------
  for (const [key, cid] of courseIds) db.insert(schema.enrollments).values({ userId: demoId, courseId: cid }).run();
  for (const s of SAMPLE_STUDENTS) {
    for (const key of s.courses) db.insert(schema.enrollments).values({ userId: userIds.get(s.username)!, courseId: courseIds.get(key)! }).run();
  }
  const follow = (a: string, b: string, at = NOW - Math.floor(rand() * 20) * DAY) =>
    db.insert(schema.follows).values({ followerId: userIds.get(a)!, followingId: userIds.get(b)!, createdAt: at }).onConflictDoNothing().run();
  for (const u of ["sofia.studies", "maya.codes", "dev_patel", "emma.r", "aisha.b", "synapse"]) follow("demo", u);
  for (const u of ["sofia.studies", "maya.codes", "theo.w", "aisha.b"]) follow(u, "demo", NOW - 3 * DAY);
  for (const a of SAMPLE_STUDENTS) {
    for (const b of SAMPLE_STUDENTS) if (a !== b && rand() < 0.45) follow(a.username, b.username);
    follow(a.username, "synapse");
  }

  // ---- Social activity on sample posts (real likes/comments rows) ------------------
  const students = SAMPLE_STUDENTS.map((s) => userIds.get(s.username)!);
  for (const [, ids] of postsByCourse) {
    for (const pid of ids) {
      const likers = students.filter(() => rand() < 0.35);
      likers.forEach((u) => toggleLike(u, pid, true));
      students.filter(() => rand() < 0.08).forEach((u) => toggleSave(u, pid, true));
      if (rand() < 0.22) {
        const n = 1 + Math.floor(rand() * 3);
        for (let k = 0; k < n; k++) {
          db.insert(schema.comments).values({ id: id(), postId: pid, userId: pick(students), body: pick(SAMPLE_COMMENTS), createdAt: NOW - Math.floor(rand() * 10 * DAY) }).run();
        }
        db.update(schema.posts).set({ commentCount: n }).where(eq(schema.posts.id, pid)).run();
      }
    }
  }

  // ---- Demo's own community post (so notifications are real) -------------------------
  const physicsId = courseIds.get("physics")!;
  const demoPost = createPost({
    authorId: demoId,
    courseId: physicsId,
    topicId: topicIds.get("physics:lenzs-law")!,
    type: "flashcard",
    title: "My Lenz's law shortcut",
    caption: "The coil is basically stubborn 😤 it always fights the change. #LenzsLaw",
    payload: {
      front: "A magnet's north pole is pushed **toward** a coil. Which way does the induced current make the coil's near face act?",
      back: "Like a **north pole** — it repels the approaching magnet. The induced current always *opposes the change* in flux (Lenz's law). Pulling the magnet away would make the near face a south pole, attracting it back.",
    },
    difficulty: 2,
    status: "published",
    visibility: "public",
    origin: "user",
    createdAt: NOW - 2 * DAY,
  });
  for (const u of ["sofia.studies", "aisha.b", "theo.w", "dev_patel"]) {
    toggleLike(userIds.get(u)!, demoPost, true);
    notify(demoId, "like", { actorId: userIds.get(u)!, postId: demoPost, now: NOW - Math.floor(rand() * 2 * DAY) });
  }
  db.insert(schema.comments).values({ id: id(), postId: demoPost, userId: userIds.get("sofia.studies")!, body: "Stubborn coil 😂 stealing this for my TA session", createdAt: NOW - DAY }).run();
  db.update(schema.posts).set({ commentCount: 1 }).where(eq(schema.posts.id, demoPost)).run();
  notify(demoId, "comment", { actorId: userIds.get("sofia.studies")!, postId: demoPost, data: { text: "Stubborn coil 😂 stealing this for my TA session" }, now: NOW - DAY });
  for (const u of ["sofia.studies", "maya.codes", "theo.w", "aisha.b"]) notify(demoId, "follow", { actorId: userIds.get(u)!, now: NOW - 3 * DAY });

  // ---- Exams --------------------------------------------------------------------------
  const at10 = (days: number) => {
    const d = new Date(NOW + days * DAY);
    d.setHours(10, 0, 0, 0);
    return d.getTime();
  };
  db.insert(schema.exams)
    .values([
      {
        id: id(),
        userId: demoId,
        courseId: physicsId,
        name: "Physics II Midterm",
        examDate: at10(9),
        topicIds: ["magnetic-flux", "faradays-law", "lenzs-law", "inductance"].map((k) => topicIds.get(`physics:${k}`)!),
        difficulty: "balanced",
        goals: "Score 85%+. Nail sign conventions in Faraday/Lenz problems.",
      },
      {
        id: id(),
        userId: demoId,
        courseId: courseIds.get("cs")!,
        name: "DSA Quiz 3",
        examDate: at10(2),
        topicIds: ["hash-tables", "big-o"].map((k) => topicIds.get(`cs:${k}`)!),
        difficulty: "balanced",
        goals: "Collision handling + load factor questions.",
      },
      {
        id: id(),
        userId: demoId,
        courseId: courseIds.get("calculus")!,
        name: "Calculus I Final",
        examDate: at10(24),
        topicIds: [],
        difficulty: "harder",
        goals: "Comfortable with chain rule + optimization word problems.",
      },
    ])
    .run();

  // ---- Study group, shared deck, challenge -------------------------------------------
  const groupId = id();
  db.insert(schema.studyGroups).values({ id: groupId, ownerId: userIds.get("sofia.studies")!, name: "Physics II Study Squad", description: "Midterm prep · we quiz each other every night at 8", inviteCode: "EMWAVE", courseId: physicsId, emoji: "🧲" }).run();
  for (const u of ["sofia.studies", "demo", "aisha.b", "theo.w", "dev_patel"]) {
    db.insert(schema.groupMembers).values({ groupId, userId: userIds.get(u)!, role: u === "sofia.studies" ? "owner" : "member" }).run();
  }
  const physPosts = db.select().from(schema.posts).where(eq(schema.posts.courseId, physicsId)).all();
  const deckId = id();
  db.insert(schema.decks).values({ id: deckId, ownerId: userIds.get("sofia.studies")!, title: "Faraday & Lenz essentials", description: "Everything that showed up on last year's midterm", courseId: physicsId, groupId, visibility: "group" }).run();
  physPosts
    .filter((p) => ["flashcard", "mcq", "equation", "numeric"].includes(p.type))
    .slice(0, 10)
    .forEach((p) => db.insert(schema.deckItems).values({ deckId, postId: p.id }).run());
  const csQuestion = db.select().from(schema.posts).where(and(eq(schema.posts.courseId, courseIds.get("cs")!), eq(schema.posts.type, "mcq"))).get();
  if (csQuestion) {
    db.insert(schema.challenges).values({ id: id(), fromUserId: userIds.get("maya.codes")!, toUserId: demoId, postId: csQuestion.id, message: "Bet you can't get this one 😏", fromCorrect: true, createdAt: NOW - 5 * 3_600_000 }).run();
    notify(demoId, "challenge", { actorId: userIds.get("maya.codes")!, postId: csQuestion.id, data: { message: "Bet you can't get this one 😏" }, now: NOW - 5 * 3_600_000 });
  }

  // ---- Sample students' XP (leaderboard) ----------------------------------------------
  for (const s of SAMPLE_STUDENTS) {
    const uid = userIds.get(s.username)!;
    let total = 0;
    for (let d = 0; d < 21; d++) {
      const amount = Math.round((s.weeklyXp / 7) * (0.5 + rand()));
      total += amount;
      const ts = NOW - d * DAY - Math.floor(rand() * 8 * 3_600_000);
      db.insert(schema.xpEvents).values({ userId: uid, amount, reason: "study", courseId: courseIds.get(pick(s.courses))!, createdAt: ts }).run();
      db.insert(schema.dailyActivity).values({ userId: uid, day: dayKey(ts), answered: 20 + Math.floor(rand() * 20), correct: 15, xp: amount, goalMet: true }).onConflictDoNothing().run();
    }
    const streak = 3 + Math.floor(rand() * 20);
    db.update(schema.users).set({ xpTotal: total, streakCurrent: streak, streakBest: streak + Math.floor(rand() * 10), lastActiveDay: dayKey(NOW - DAY) }).where(eq(schema.users.id, uid)).run();
    // Topic-level progress summaries so profiles and the leaderboard show "topics remembered".
    const levels = ["seen", "learning", "understood", "retained", "mastered"] as const;
    for (const [key, tid] of topicIds) {
      const [courseKey] = key.split(":");
      if (!s.courses.includes(courseKey)) continue;
      const strength = Math.min(0.95, s.weeklyXp / 1800 + (rand() - 0.5) * 0.5);
      const level = levels[Math.max(0, Math.min(4, Math.floor(strength * 5)))];
      const attempts = 6 + Math.floor(rand() * 30);
      const accuracy = Math.max(0.3, Math.min(0.98, strength + (rand() - 0.5) * 0.2));
      db.insert(schema.topicMastery)
        .values({
          userId: uid,
          topicId: tid,
          courseId: courseIds.get(courseKey)!,
          seenCount: attempts + 4,
          attemptCount: attempts,
          correctCount: Math.round(attempts * accuracy),
          recentAccuracy: accuracy,
          ability: 1000 + Math.round((accuracy - 0.5) * 400),
          retention: level === "retained" || level === "mastered" ? 0.85 + rand() * 0.1 : 0.5 + rand() * 0.3,
          level,
          lastSeenAt: NOW - Math.floor(rand() * 5) * DAY,
          lastAttemptAt: NOW - Math.floor(rand() * 5) * DAY,
          updatedAt: NOW,
        })
        .onConflictDoNothing()
        .run();
    }
  }

  // ---- Simulated study history for the demo learner -----------------------------------
  // A hidden "true skill" per topic drives simulated answers, so the analytics computed by
  // the real engine show realistic strengths (derivatives) and weaknesses (Faraday/Lenz).
  const skill = new Map<string, number>();
  const topicKeyById = new Map<string, string>();
  for (const [k, v] of topicIds) topicKeyById.set(v, k.split(":")[1]);
  const baseSkill: Record<string, number> = {
    "faradays-law": 0.42, "lenzs-law": 0.38, "magnetic-flux": 0.6, inductance: 0.55, "electric-fields": 0.75,
    "derivative-basics": 0.93, "chain-rule": 0.72, limits: 0.88, "product-quotient": 0.85, integrals: 0.6,
    "hash-tables": 0.62, "big-o": 0.8, recursion: 0.7, lift: 0.7, drag: 0.6, laplace: 0.45,
  };
  const skillOf = (topicId: string | null) => {
    if (!topicId) return 0.65;
    if (!skill.has(topicId)) skill.set(topicId, baseSkill[topicKeyById.get(topicId) ?? ""] ?? 0.66);
    return skill.get(topicId)!;
  };
  const skipDays = new Set([15, 11, 8]);
  let simAnswers = 0;
  for (let d = 18; d >= 1; d--) {
    if (skipDays.has(d)) continue;
    const dayStart = new Date(NOW - d * DAY);
    dayStart.setHours(18, 30 + Math.floor(rand() * 60), 0, 0);
    const sessionStart = dayStart.getTime();
    let t = sessionStart;
    const shown: string[] = [];
    const target = d <= 6 ? 22 + Math.floor(rand() * 6) : 10 + Math.floor(rand() * 16);
    let answered = 0;
    let guard = 0;
    while (answered < target && guard++ < 12) {
      const page = getFeedPage({
        userId: demoId,
        exclude: shown,
        limit: 8,
        now: t,
        seed: Math.floor(rand() * 1e9),
        session: { startedAt: sessionStart, acknowledged: ["goal", "break", "caught_up"] },
      });
      const posts = page.entries.filter((e) => e.kind === "post");
      if (!posts.length) break;
      for (const e of posts) {
        if (e.kind !== "post") continue;
        const post = db.select().from(schema.posts).where(eq(schema.posts.id, e.post.id)).get()!;
        shown.push(post.id);
        db.insert(schema.interactions).values({ userId: demoId, postId: post.id, kind: "impression", value: 1, createdAt: t }).run();
        if (QUESTION_TYPES.includes(post.type as never)) {
          const sk = skillOf(post.topicId);
          const card = db.select().from(schema.srsCards).where(and(eq(schema.srsCards.userId, demoId), eq(schema.srsCards.postId, post.id))).get();
          const { retrievability } = await import("../src/lib/learning/srs");
          const r = card && card.reps > 0 ? retrievability(card, t) : null;
          const p = Math.min(0.97, Math.max(0.08, r !== null ? 0.12 + 0.85 * r * sk : sk * (1.12 - 0.08 * post.difficulty)));
          const correct = rand() < p;
          const x = rand();
          const confidence = correct ? (x < 0.5 ? "knew" : x < 0.82 ? "somewhat" : "guessed") : x < 0.14 ? "knew" : x < 0.55 ? "guessed" : "unknown";
          recordAttempt({
            userId: demoId,
            post,
            correct,
            confidence: post.type === "flashcard" ? null : confidence,
            selfRating: post.type === "flashcard" ? (correct ? (x < 0.4 ? "easy" : "good") : x < 0.5 ? "again" : "hard") : undefined,
            timeMs: 6000 + Math.floor(rand() * 30000),
            context: "feed",
            now: t,
          });
          if (post.topicId) skill.set(post.topicId, Math.min(0.95, sk + (correct ? 0.005 : 0.002)));
          answered++;
          simAnswers++;
        } else {
          recordSeen(demoId, post, 5000 + Math.floor(rand() * 15000), 0, t);
        }
        if (rand() < 0.08) toggleLike(demoId, post.id, true);
        if (rand() < 0.04) toggleSave(demoId, post.id, true);
        t += 20_000 + Math.floor(rand() * 50_000);
        if (answered >= target) break;
      }
    }
  }
  const demo = db.select().from(schema.users).where(eq(schema.users.id, demoId)).get()!;
  console.log(`Simulated ${simAnswers} answers for @demo → ${demo.xpTotal} XP, ${demo.streakCurrent}-day streak`);
  console.log(`\nDone. Sign in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
