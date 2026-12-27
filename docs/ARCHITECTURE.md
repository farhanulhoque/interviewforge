# Architecture

This explains how the app is put together and why. Read [COACHING.md](COACHING.md) for the rubrics and prompts specifically.

## The stack

| Part | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript | Frontend and backend in one project and one deployment. One stack to get stuck in, not two. |
| Database and sign-in | Supabase (Postgres) | Progress tracking is relational query work, and Supabase adds sign-in and per-user security rules with very little code. |
| AI | Anthropic SDK, server-side only | The key never reaches the browser. |
| Speech to text | OpenAI transcription API (optional) | Anthropic has no transcription API. |
| Payments | Stripe Checkout and customer portal | Stripe hosts the payment pages, so the app never handles card details. |
| Styling | One plain CSS file with design tokens | No build configuration. Every colour is a token, so the light and dark themes stay in step. |

## The four switches

The central design idea: every external service is optional and has a local stand-in. `src/lib/config.ts` decides which is used by checking whether the environment variables are present.

```
                     variables set?         stand-in when not
AI coach             ANTHROPIC_API_KEY      demo coach (lib/ai/mock.ts)
Storage and sign-in  Supabase URL + key     one local user, JSON file (lib/store/local.ts)
Speech to text       OPENAI_API_KEY         browser SpeechRecognition
Billing              Stripe keys            no limits at all
```

This is what lets the app run with nothing but `npm install`. It also makes each service independently testable: you can run the real coach against the local file, for example.

The cost is two implementations of storage and of the coach. That is kept manageable by putting each behind one small interface, described next.

## Request flow

Answering a question, end to end:

```
Browser: InterviewRoom.tsx
   │  POST /api/turns/:id/answer  { answer, input_mode }
   ▼
API route: app/api/turns/[id]/answer/route.ts
   │  checks who is signed in, validates the body
   ▼
Flow: lib/interview.ts  answerTurn()
   │  loads the turn and its session
   │  walks up parent_turn_id to collect the follow-up thread
   ▼
Coach: lib/ai/index.ts  evaluateAnswer()
   │  real model (anthropic.ts) or demo (mock.ts)  →  raw dimension scores and text
   │  lib/coach/scoring.ts  →  computes the 0-10 overall, repairs anything malformed
   ▼
Storage: lib/store  saveAnswer()
   │  local file or Supabase
   ▼
Response: { data: <the updated turn> }
```

API routes are deliberately thin. All decisions live in `lib/`, where they can be read and tested without thinking about HTTP.

## The layers

### `lib/coach/`: the product's core

Plain data and pure functions, no I/O.

- `rubrics.ts`: the tracks, their four dimensions each, and the anchors for scores 1, 3 and 5. Also the level bar.
- `companies.ts`: company profiles (Google and a general one).
- `scoring.ts`: turns the coach's raw output into stored feedback and computes the overall score.

### `lib/ai/`: talking to the coach

- `prompts.ts`: every prompt, in one file.
- `anthropic.ts`: calls Claude with structured outputs (a JSON schema the reply must match), then validates the reply with zod.
- `mock.ts`: the demo coach.
- `index.ts`: picks one, and converts failures into a clean error for the user.

### `lib/store/`: storage

`types.ts` defines the `Store` interface. `local.ts` and `supabase.ts` both implement it. `index.ts` returns whichever is configured. Nothing outside this folder knows which one is in use.

### `lib/interview.ts`: the flow

Three functions: `startSession`, `nextQuestion`, `answerTurn`. This is where plan limits are enforced, where the follow-up thread is assembled, and where question generation is given the user's past questions and weak areas.

### `lib/progress.ts`: analytics

Pure functions over stored turns: the trend, per-dimension averages, focus areas, the redo list and the streak. Because they take plain arrays, they behave identically for both storage backends.

### `lib/billing.ts`: plan rules

One function, `getEntitlements`, returns what a user may do. Every limit in the app is a read of that result. The free-session limit uses the lifetime counter `profiles.sessions_started` (kept by a database trigger), so deleting sessions never gives free sessions back.

### `lib/ratelimit.ts`: cost protection

Per-user per-minute and per-day limits on real model calls and on transcription. In memory, so per server instance.

## Data model

Three tables (see `supabase/schema.sql`; the local file has the same shape):

```
profiles   one per user          id, email, plan, stripe_customer_id, sessions_started
sessions   one mock interview    id, user_id, track, level, role, company
turns      one question          id, session_id, user_id, parent_turn_id, kind,
                                 question, answer, input_mode, feedback (JSON), overall
```

**A turn is created when the question is asked**, with an empty answer, and filled in when it is answered. That is why reloading the page mid-question brings you back to the same question.

**Follow-ups are linked, not nested.** A follow-up is an ordinary turn whose `parent_turn_id` points at the turn it follows. To grade it, the server walks up that chain and sends the whole thread to the coach.

**Feedback is stored as one JSON document**, with `overall` copied into its own column. The JSON keeps the full rubric breakdown without a table per dimension; the separate column makes sorting and averaging in SQL cheap.

**Field names are the same everywhere.** Database columns, TypeScript types (`lib/types.ts`) and API responses all use the same snake_case names, so there is no mapping layer to get out of sync.

## The API contract

Every route returns exactly one of two shapes:

```json
{ "data": ... }
{ "error": { "code": "limit_reached", "message": "You have used all 3 free sessions..." } }
```

`lib/api.ts` (server) produces them and `lib/client.ts` (browser) unwraps them. Routes never build responses by hand, so the two sides cannot disagree about the envelope. Error messages are written to be shown to the user as they are.

## Sign-in

With Supabase on:

- The login page (`components/LoginForm.tsx`) signs in from the browser. Supabase stores the session in cookies.
- `src/middleware.ts` runs before each request and refreshes the session when its token is close to expiring.
- Server code calls `getUser()` in `lib/auth.ts`, which asks Supabase to verify the token. Pages redirect to `/login` if there is no user; API routes return 401.
- Database queries use a client that carries the user's session, so the database's own security rules apply.

With Supabase off, `getUser()` returns a fixed local user and none of the above runs.

## Voice

`components/useVoice.ts` hides two engines behind one hook:

- **Server engine**: `MediaRecorder` captures audio; on stop it is posted to `/api/transcribe`, which forwards it to OpenAI and returns text.
- **Browser engine**: the built-in `SpeechRecognition`, with a fresh recognizer for each recording and automatic restart when Chrome stops listening after a pause.

Both append to the text already in the answer box. Transcription is "record, then transcribe" and not live streaming, because the app grades complete answers; streaming would add a persistent connection and a lot of complexity for little gain.

Questions are read aloud with the browser's `speechSynthesis`, which costs nothing and has no latency.

## Billing

- **Upgrade**: the browser asks `/api/billing/checkout` for a Stripe Checkout link and is redirected to Stripe.
- **Confirmation**: Stripe calls `/api/billing/webhook`. The route verifies Stripe's signature, then uses the service-role key to set `plan = 'pro'`. This is the only code path that can change a plan.
- **Enforcement**: `startSession` and the progress route check `getEntitlements` on the server. Hiding a button in the UI is never the only protection.

## Design decisions worth knowing

- **The overall score is computed, not generated.** The model scores four dimensions against anchors; the server averages them. A single number from a model drifts from day to day, and progress tracking depends on it not drifting.
- **The question is generated before the session is created.** If the AI call fails, no empty session is left behind and no free session is used up.
- **Asking for the next question is idempotent.** If a question is already waiting, it is returned again, so a double-click or reload cannot create duplicates.
- **A failed evaluation never loses the answer.** The text stays in the box and the turn stays open, so you can submit again.
- **Candidate text is treated as data.** Answers are wrapped in tags, angle brackets are escaped, and the system prompt tells the model to ignore instructions inside them. See [COACHING.md](COACHING.md).
