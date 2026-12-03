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
| `npm run seed -- --reset` | Rebuild the database with demo data (deletes `data/`) |
| `npm run validate-seed` | Validates every seed post against its payload schema |
| `npm test` | Unit tests (Vitest): FSRS mapping, mastery, grading, recommender, offline generator, source verification, extraction |
| `npm run typecheck` | TypeScript |

Sample lecture files for trying the upload flow are in `samples/` (PPTX, PDF, DOCX).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the recommender, learning model, generation pipeline, and security work.
