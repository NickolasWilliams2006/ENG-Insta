# Synapse: studying that feels like scrolling

Synapse is an educational social platform with an Instagram-style interface and a TikTok-style feed. The ranking goal is **remembering**, not watch time. Students upload lecture slides or notes, review the AI-generated posts (concept cards, quizzes, flashcards, worked problems, reels), and publish only what they approve. The feed then brings each topic back right before it would be forgotten.

```
npm install
npm run seed          # creates data/synapse.db with 5 courses, 220 posts, a demo learner and classmates
npm run dev           # http://localhost:3000 → “Explore the demo account”
```

Demo login: `demo@synapse.app` / `synapse-demo`. Everything below works **without an API key**: the app falls back to an offline generator and an offline assistant, and tells you so. Add `ANTHROPIC_API_KEY` to turn on Claude for generation, explanations, hints, and practice exams (see [Configuration](#configuration)).

---

## What works today

| Area | Status | Notes |
|---|---|---|
| Infinite learning feed | ✅ | 12 post formats; learning-first ranking with a "why you're seeing this" label; healthy checkpoints that stop infinite scroll (daily goal, session break, "you're caught up"). |
| Answering | ✅ | Tap/swipe to answer; "How sure are you?" confidence; hints; step-by-step solutions; numeric answers with units and tolerance; diagnoses common mistakes (factor-of-10 slips, sign errors, known misconceptions). |
| Spaced repetition | ✅ | FSRS (ts-fsrs). Confidence changes the grade: a correct guess is scheduled much sooner than a confident correct answer. |
| Mastery model | ✅ | Seen → Learning → Understood → Retained → Mastered. "Retained" and "Mastered" require correct recall separated by days, never a single correct answer. |
| Lecture → feed | ✅ | PDF, PPTX (with speaker notes), DOCX, TXT/Markdown. A 12-slide deck yields about 40 drafts offline. Every draft links to its slide or page. **Nothing is published until you select it.** |
| Images of handwritten notes | ⚙️ needs key | Transcribed with Claude vision. Without a key, the upload explains why it can't be read. |
| Draft review | ✅ | Edit, regenerate (with an instruction such as "make it harder"), delete, select, and publish as Only me, Followers, Group, or Public. Instructor-provided files can only be published as private or group. |
| Exams | ✅ | Exam date, topics, and goal → predicted readiness, weakest topics first, and a day-by-day plan. The feed shifts priority as the exam approaches (learn → practice → review). |
| Practice exams | ✅ | Timed, with sections, auto-submit, and per-question origin labels (Instructor, AI-generated, Question bank). Offline mode builds exams from the question bank only. |
| Study assistant | ✅ offline / ⚙️ full with key | Answers grounded in your documents with numbered sources linking to the exact slide. Modes: Ask, Hint first, Step by step, Study plan. Offline it quotes your sources instead of paraphrasing. |
| Progress dashboard | ✅ | Seen → answered → remembered funnel, forgetting curve, memory strength, confidence calibration, upcoming reviews, weak topics, misconceptions. |
| Social | ✅ | Profiles, follow, likes, comments, saves, share-to-group, decks, study groups with invite codes, challenges ("bet you can't get this"), notifications, friends and global leaderboards. XP rewards correct recall and retention milestones, not time spent. |
| Explore and Reels | ✅ | Search across topics, posts, people, and courses (SQLite FTS5). Full-screen reels with optional narration (browser speech). |
| Privacy | ✅ | Uploads are always private. Posts default to "Only me". Data export (JSON) and account deletion. |

---

## Configuration

Copy `.env.example` to `.env.local`. **Never commit real keys.** `.env*` is git-ignored except the example.

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | optional | Enables Claude for generation, the assistant, practice-exam questions and grading, and image transcription. Without it the app runs in offline mode and says so in the UI. |
| `SYNAPSE_MODEL` | optional | Override the Claude model ID (the default is set in `src/lib/ai/client.ts`). |
| `SYNAPSE_AI_EFFORT` | optional | `low`, `medium` (default), or `high`. Trades answer depth for latency and cost. |
| `SYNAPSE_ANTHROPIC_BASE_URL` | optional | Route Claude calls through a gateway or proxy. |
| `DATA_DIR` | optional | Where the database and uploads live (default `./data`). |
| `DATABASE_PATH` | optional | Override the SQLite file location. |
| `INSECURE_COOKIES` | local only | Set to `1` to run `next start` over plain `http://localhost` (production cookies are `Secure`). |

## Cover art

Reels, concept and equation cards, explore tiles and course pages show cover illustrations from `public/media/covers`. Covers cover eight subjects: electromagnetism, circuits, signals, calculus, differential equations, aerospace, structures and computing.

- **How a cover is chosen:** matched to each post by its topic and course name (`src/lib/media/covers.ts`). Your own imported courses get matching art automatically; posts that match no subject keep the course-color gradient.
- **Decorative only:** the images are AI-generated, contain no text or diagrams, and course pages label them "AI illustration". Every fact, equation and plot is still rendered from the post's own data.
- **Adding more art:** drop a square `.webp` into `public/media/covers` and add its file name and keywords to `SUBJECTS`.

## Import your own notes

Bring a whole folder of course material into your account at once. The files stay on your computer: they're stored privately and turned into **draft** posts that nothing publishes until you review them.

1. Sign up in the app with the username you want (e.g. `nick2006`).
2. Preview what will be imported, then import:

```
npm run import -- --user nick2006 --path "C:\Users\you\Downloads\junior 2026" --dry-run
npm run import -- --user nick2006 --path "C:\Users\you\Downloads\junior 2026"
```

How the importer handles files:
- **Inputs:** a folder (with subfolders), a single file, or a `.zip`.
- **File types:** PDF, PPTX, DOCX, TXT/Markdown, plus photos of notes (needs `ANTHROPIC_API_KEY`). It names what it skips and how to convert it: old `.ppt`/`.doc`, OneNote, Keynote, HEIC.
- **Courses** are detected from course codes in folder or file names (`AOE 2054/…`, `MATH4564_hw5.pdf`), else the top-level folder; `--course "Name"` overrides. New courses are created as private workspaces.
- **Instructor material:** lecture slides, textbook pages and exams are marked as instructor material, so their posts can be private or shared with a study group but never made public.
- **Re-running** skips files already imported. `--no-drafts` imports without generating posts; `--engine offline` avoids API costs even when a key is set.

Review the drafts from **Create** (each document has *Review drafts*) or from the notification bell.

## Deploy a test server

Synapse runs as **one long-running Node server** that keeps SQLite and uploads on disk. It needs a host with a persistent volume. Serverless hosts like Vercel or Netlify won't work: their filesystem is wiped between requests. The included `Dockerfile` works on any Docker host. On first boot the container applies migrations and loads the demo data, then skips the demo data on later boots.

### Railway (recommended: deploys from GitHub, keeps data)

1. Go to [railway.com](https://railway.com), sign in with GitHub, choose **New Project → Deploy from GitHub repo**, and pick this repository. Railway detects the `Dockerfile` and builds it in about 3 minutes.
2. Open the service, then **Add a volume** with mount path **`/data`**. Without a volume, every redeploy starts from fresh demo data.
3. Under **Settings → Networking**, click **Generate Domain**. Open the URL and use **Explore the demo account**.
4. Optional: under **Variables**, add `ANTHROPIC_API_KEY` to turn on Claude features. The service redeploys automatically.

Every push to `main` redeploys. Railway gives new accounts trial credit; check its current pricing for after that.

### Render (free tier, data resets)

**New → Web Service**, connect the repo; Render detects the Dockerfile. The free instance works for a quick look, but it has no persistent disk: uploads and progress reset whenever it restarts or sleeps (after about 15 minutes idle; the next visit takes about a minute to wake). To keep data, use a paid instance with a **Disk** mounted at `/data`.

### Your own computer or any Docker host

```
docker build -t synapse .
docker run -p 3000:3000 -v synapse-data:/data synapse     # http://localhost:3000
# add  -e ANTHROPIC_API_KEY=...  to enable Claude
```

Anyone with the link can sign up or use the shared demo account, so treat a test server as public. Don't upload private material to it.

### What a production deployment still needs

These integrations have an interface in place but need a service and credentials you choose:

- **File storage.** `src/lib/storage.ts` writes to local disk. Swap it for S3, GCS, or Supabase Storage (same three functions).
- **Database.** SQLite through Drizzle suits a single server. For multiple servers, move to Postgres (the Drizzle schema ports directly; FTS5 search becomes `tsvector`).
- **Rate limits.** `rateLimit()` in `src/lib/api.ts` keeps counters in memory. Behind a load balancer, back it with Redis.
- **Background jobs.** Generation runs after the response via Next's `after()`. At scale, move it to a queue (e.g. BullMQ or SQS) and a worker.
- **Email.** There is no email provider yet, so no password-reset or notification emails.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run import -- --user <name> --path <folder>` | Bulk-import your own notes as private drafts (see [Import your own notes](#import-your-own-notes)) |
| `npm run start:prod` | Load demo data if the database is empty, then start the production server (what the Docker image runs) |
| `npm run seed -- --reset` | Rebuild the database with demo data (deletes `data/`) |
| `npm run validate-seed` | Validates every seed post against its payload schema |
| `npm test` | Unit tests (Vitest): FSRS mapping, mastery, grading, recommender, offline generator, source verification, extraction |
| `npm run typecheck` | TypeScript |

Sample lecture files for trying the upload flow are in `samples/` (PPTX, PDF, DOCX).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the recommender, learning model, generation pipeline, and security work.
