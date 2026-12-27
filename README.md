# InterviewForge

A voice-first mock-interview coach. Pick a track, level and company, answer a realistic interview question out loud, and get blunt, rubric-based feedback plus the follow-up a real interviewer would ask next. Every answer is saved, so you can see whether you are improving and which areas to drill.

## Run it in two minutes

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. That is all: no accounts, no keys, no database setup.

Out of the box the app runs in **local demo mode**:

- Your data is saved to a file on your machine (`.data/db.json`).
- The coach is a built-in stand-in. It asks questions from a small bank and scores with keyword heuristics. It exists so you can use every screen before paying for anything. **Its scores are not real evaluations**, and the app says so on every page.

To get real feedback, add an Anthropic API key (next section). That is the one step that matters for actually practising.

## The four switches

Each optional service turns on when you add its variables to a file called `.env.local` and restart the server. Create the file by copying the template:

```bash
# macOS / Linux
cp .env.example .env.local
# Windows PowerShell
copy .env.example .env.local
```

| Switch | Variables | Off (default) | On |
|---|---|---|---|
| **AI coach** | `ANTHROPIC_API_KEY` | Demo coach (heuristics) | Real rubric-based feedback from Claude |
| **Accounts and database** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | One local user, data in `.data/db.json` | Sign-in, data in Postgres |
| **Voice transcription** | `OPENAI_API_KEY` | Browser speech recognition (Chrome and Edge only) | Server transcription, works in every browser |
| **Billing** | `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` (needs Supabase) | No limits, everything unlocked | Free tier and paid plan |

The **Account** page in the app shows which switches are currently on.

The switches are independent. A sensible order:

1. **Anthropic key**: makes the coach real. Still local, still single-user. This is all you need to dogfood it.
2. **Supabase**: when you want accounts, or want to deploy it.
3. **OpenAI key**: when browser voice recognition annoys you.
4. **Stripe**: when you are ready to charge.

Step-by-step instructions for each are in [docs/SETUP.md](docs/SETUP.md).

## What it does

- **Three tracks**: behavioral, coding (talking through an approach), and system design.
- **Four levels**: new grad to staff. The bar moves with the level.
- **Company calibration**: Google (built around its four hiring attributes) or a general big-tech bar.
- **Rubric scoring**: four dimensions per track, each scored 1 to 5 against written anchors. The 0 to 10 overall score is computed from them, so scores stay comparable over time.
- **Follow-up threads**: the follow-up becomes the next question, and the coach sees the whole thread when grading it, so it can catch a dodge or a contradiction.
- **Voice**: answer by speaking; optionally have questions read aloud.
- **History**: every session, answer and piece of feedback is kept and can be reopened.
- **Progress**: score trend, per-dimension averages, weakest areas, and a list of questions to redo. New questions are steered towards your weak areas.
- **Plans**: a free tier (3 sessions, behavioral only) and a paid tier (everything), enforced on the server. Deleting sessions does not reset the free count.
- **Accounts**: sign-in with email or Google, password reset, data export and account deletion.
- **A landing page** for signed-out visitors (also at `/welcome`), privacy and terms pages, and light and dark themes.

## Decisions and tradeoffs

The choices that shaped the build, why each was made, and what it costs. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/COACHING.md](docs/COACHING.md) go deeper.

**The model scores the parts; the server computes the total.** Claude scores four rubric dimensions from 1 to 5 against written anchors. The 0 to 10 overall is their average, worked out in code. A single number written by a model drifts between runs, and a progress chart is only worth looking at if scores stay comparable week to week.
*Cost:* the four dimensions are weighted equally, even for a question where one matters more.

**Structured outputs, then validation anyway.** The grading request carries a JSON schema: scores are an integer enum of 1 to 5, and no extra fields are allowed. The reply is still checked with zod and repaired before it is saved (out-of-range scores are clamped, and a missing dimension scores 1), so one odd response cannot corrupt someone's history. An earlier version asked for JSON in prose and broke whenever the model added a sentence. Forced tool calls, the usual alternative, are rejected by current models.
*Cost:* the shape is defined twice, once in the schema and once in zod, and the two must change together.

**Every outside service is optional.** Claude, Supabase, OpenAI transcription and Stripe each switch on when their environment variables are set, and each has a local fallback. With no keys at all you get the full app, with file storage and a heuristic demo coach. So anyone can clone and run it in two minutes, and each integration could be built and tested on its own.
*Cost:* two storage implementations sit behind one interface and must be kept in step. The demo coach's scores are not real, so the app labels them as such on every page.

**Same field names everywhere.** Columns in Postgres, the types in `src/lib/types.ts` and the API responses all use the same snake_case names, so there is no mapping layer to drift out of sync.
*Cost:* snake_case property names in TypeScript, which is unusual.

**Security enforced in the database, not only in the API.** Every table has Supabase row-level security, so a bug in an API route still cannot return another user's data. The free-session limit uses a lifetime counter that a database trigger increments and users cannot write to, so deleting sessions does not reset it.
*Cost:* more logic lives in SQL, which is harder to test locally. The two-user check of row-level security has not been run yet (see [docs/STATUS.md](docs/STATUS.md)).

**The candidate's answer is treated as untrusted input.** It goes in the user message inside tags, with angle brackets escaped. The system prompt says any request inside it to change the scoring counts as an off-topic answer. Once scores drive a chart, a score that can be talked up is worthless.
*Cost:* this reduces prompt injection; it cannot rule it out.

**Follow-ups are graded with the whole thread.** When grading a follow-up answer, the coach sees the earlier questions and answers, so it can catch a dodge or a contradiction.
*Cost:* longer prompts on follow-ups. The system prompt (persona and rubric) is cached to offset some of that.

**Failures never cost the user anything.** The first question is generated before the session is created, so a failed AI call neither leaves an empty session nor uses up a free one. Asking for the next question is idempotent, so a double-click cannot create duplicates. A failed grade keeps the answer in the box and the question open.
*Cost:* there is a short wait on "Start interview" before the room opens.

**Voice: the browser first, the server optional.** The browser's speech recognition is free and shows words as you speak. Server transcription, through OpenAI, works in every browser.
*Cost:* the free path only works in Chrome and Edge, and those browsers send the audio to their vendor. The server path is charged per minute and shows text only after you stop.

**Cost controls without extra infrastructure.** Each user is rate-limited to 8 AI calls a minute and 150 a day (configurable), counted in memory.
*Cost:* on serverless hosting each warm instance counts separately. A shared store such as Redis is the fix if that matters. Provider spending caps remain the hard ceiling.

### Known gaps

- The Claude coach has been run live. Supabase, Stripe and OpenAI transcription are built to their documented APIs but have not yet been run against the live services.
- Tests are one end-to-end smoke script (31 checks); there is no unit-test suite yet.
- The coding track is approach-only: you talk through a solution, with no code editor or execution.

The full list of what has been verified, and what has not, is in [docs/STATUS.md](docs/STATUS.md).

## Project layout

```
src/
  app/                    Pages and API routes (Next.js App Router)
    page.tsx              Practice (start an interview)
    session/[id]/         The interview itself
    history/  progress/  account/  login/
    api/                  All server endpoints (see docs/API.md)
    auth/                 Sign-in callback and sign-out
  components/             UI pieces (InterviewRoom, FeedbackView, TrendChart, useVoice ...)
  lib/
    coach/                Rubrics, company profiles, scoring  <- the product's core
    ai/                   Prompts, the Anthropic coach, the demo coach
    store/                Storage: one interface, local-file and Supabase versions
    interview.ts          The flow: start session, next question, grade answer
    progress.ts           Analytics
    billing.ts            Plan rules
    config.ts             The four switches
supabase/schema.sql       Database tables and security rules
scripts/smoke.mjs         End-to-end API test
docs/                     Documentation
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with live reload |
| `npm run build` then `npm start` | Build and run the production version |
| `npm run typecheck` | Check TypeScript types |
| `npm run smoke` | Run the end-to-end API and page test against a running server (local mode). Set `BASE_URL` to test another port |

## Documentation

| Document | Read it when |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | You want to turn on the real coach, accounts, voice or billing, or deploy |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | You want to understand how the pieces fit and why |
| [docs/COACHING.md](docs/COACHING.md) | You want to tune the rubrics, prompts or the Google profile |
| [docs/API.md](docs/API.md) | You are changing or calling an endpoint |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Something is not working |
| [docs/STATUS.md](docs/STATUS.md) | You want to know what has been tested, what has not, and what to build next |

## Resetting local data

Stop the server and delete the `.data` folder. It is recreated on the next run.
