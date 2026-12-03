# Architecture

Synapse is one Next.js 16 app (App Router). Server components read SQLite through Drizzle, route handlers under `src/app/api` serve the JSON API, and client components handle the interactive feed. Business logic lives in `src/lib`, so pages and routes stay thin.

```
src/
  app/(app)/…            pages: feed, explore, reels, study, exams, practice, upload, drafts, assistant, progress, social
  app/api/…              38 route handlers (JSON; the assistant streams NDJSON)
  components/            UI by area: post bodies, feed, study, charts, assistant, social, settings
  lib/
    db/                  Drizzle schema + SQLite connection (WAL), FTS5 search tables
    auth/                scrypt password hashes, opaque session tokens in HttpOnly cookies
    learning/            FSRS scheduling (srs.ts), mastery levels (mastery.ts), Elo ability/difficulty (elo.ts)
    recommender/         candidate loading + scoring context (index.ts), pure ranking (score.ts)
    ingest/              PDF / PPTX / DOCX / TXT text extraction with locators
    generate/            Claude generator, offline generator, source verification
    posts/               payload schemas (zod) per post type, grading, view models + visibility rules
    services/            use cases: answering, generation jobs, exams, practice, assistant, social, progress
    ai/client.ts         the only place that talks to the Anthropic API
```

## Learning model

**Answer → grade.** `gradeFrom(correct, confidence, hints)` maps an answer to an FSRS rating. A wrong answer is *Again*. A correct answer is *Easy* if "I knew this", *Good* if "somewhat sure", *Hard* if guessed, and *Again* if "I didn't know". Hints cap the grade. The answer service updates the card (`srs_cards`), the topic's Elo ability, the recent-accuracy moving average, and counts overconfident errors (wrong while "I knew this"), which feed the misconception list.

**Mastery** (`computeLevel`) is evidence-based and keeps these steps separate:

| Level | Evidence required |
|---|---|
| Seen | Impressions only |
| Learning | Has attempted questions |
| Understood | ≥3 correct answers on ≥2 different questions, recent accuracy ≥70% |
| Retained | ≥2 correct recalls after ≥2-day gaps, on ≥2 different days, predicted recall ≥80% |
| Mastered | Stability ≥30 days, recall across a ≥7-day gap, ≥4 review days, accuracy ≥85% |

## Recommender

`getFeedPage` loads candidates the viewer may see. `scoreCandidate` gives each one an interpretable score built from named components:

- **Due reviews**, weighted by how much the card has faded (1 − R).
- **Weak topics**: (1 − accuracy) × (1 − mastery), plus misconceptions.
- **Exam proximity**: urgency grows as the date nears. The exam phase shifts the mix from teaching (more than 14 days out) to practice (3–14 days) to review (3 days or less).
- **Desirable difficulty**: Elo-predicted success near 75% (65% for "harder" exam goals).
- **Scaffolding**: teach before testing on new topics.
- **Penalties** for posts already mastered or already seen.
- **Small social, popularity, and affinity terms**, deliberately capped so engagement can't outrank learning.

The highest-weighted component becomes the "why am I seeing this" label. `diversify` then re-ranks the page:

- **Hard rules** (only skipped if nothing else is left): no topic twice in a row, no format three times in a row.
- **Review guarantee**: a due review at least every 4th slot.
- **Mixed feed**: avoids long runs of pure review.

**Session completion** is detected when the daily goal is met, the session length is reached, or there's nothing due and nothing new. The feed then inserts a checkpoint that blocks infinite scroll until acknowledged.

## Lecture → feed pipeline

1. **Upload** (`/api/upload`): size and extension allow-list, stored under `DATA_DIR/uploads/<user>/<random>`, served only through authenticated handlers. Documents are always private.
2. **Extract** (`lib/ingest/extract.ts`): sections with locators (`Slide 4`, `p. 2`, `§ 3`), including PPTX speaker notes. Images go to Claude vision when a key is set.
3. **Generate** (a background job via `after()`, with polled progress):
   - **Claude** produces typed posts per section. Each must include an evidence quote from its section.
   - `verify.ts` checks that the quote really appears in the source, tolerating formatting noise but not invented text. Unverified items are flagged "Need a closer look" with an uncertainty note.
   - **Offline**: a rule-based generator turns definitions, equations, and key sentences into flashcards, fill-ins, matching MCQs, true/false, concept cards, equation cards, reels, and a summary carousel, all quoting the source verbatim. It never writes new explanations or numbers.
4. **Review** (`/drafts/[jobId]`): nothing starts selected. The learner edits, regenerates, or deletes drafts, then publishes a selection with an explicit visibility. Instructor-origin material can't go public.

## Assistant

`retrieve()` runs an FTS5 search over document sections the user may access: their own uploads plus public material from enrolled courses, never another user's private uploads. With Claude, the model gets numbered `<sources>` and must cite them, say when the materials don't cover something, and give hints before full solutions. Offline, the reply quotes the top passages and links practice posts. Study plans come from exam data (`buildStudyPlan`), not documents. If no course is selected, a course named in the message ("…for PHYS 2306", "diff eq") is used.

## Security and privacy

- Passwords hashed with scrypt; constant-time compare; failed-login throttle.
- Sessions are random tokens stored hashed server-side, in `HttpOnly`, `SameSite=Lax` cookies that are `Secure` in production.
- Every route handler except login and signup authenticates. Post visibility (`canView`: private, followers, group, public) is enforced on reads, search, the feed, and assistant retrieval.
- Request bodies are validated with zod. Post payloads are validated per type before storage.
- Per-user rate limits on AI-cost endpoints (assistant, generation, regeneration, practice exams) and uploads; per-IP limit on signup.
- No secrets in code. The Anthropic key is read from the environment on the server only and never sent to the browser.
- Data export (`/api/me/export`) and full account deletion (posts, uploads, progress, messages).
