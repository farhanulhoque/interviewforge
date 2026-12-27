# Status: what is tested, what is not, what is next

## What has been verified

Run and checked in **local demo mode** (no keys), most recently on 2026-11-29:

- `npm install`, `npm run typecheck` and `npm run build` all succeed.
- `npm run smoke` passes (31 checks). It drives the whole API: start a session, reject bad input, answer, receive rubric feedback, refuse a second answer, ask the follow-up, idempotent next-question, new question, read back, list, progress, redo list, retry, delete; plus: deleting sessions does **not** lower the free-session count, data export downloads a file, account deletion refuses without the typed confirmation, and every page (landing, practice, history, progress, account, privacy, terms, 404) renders.
- Every page was screenshotted in Chrome at desktop width (light and dark) and at phone widths. An automated sweep of every page and state at **320 px and 390 px** found no horizontal overflow.
- States that need services were rendered through a temporary preview harness (since removed) and checked visually: sign-in, sign-up with an error, forgot and reset password, free-plan quota, limit reached, the recording state (with a simulated speech recogniser), the grading animation (with simulated network delay), the blocked-microphone message, and Claude-length feedback.
- **Accessibility:** every text colour pair was measured against WCAG AA (4.5:1) in both themes, and the failing ones were fixed: primary buttons, faint labels, and the amber, red and green badge text. The bright brand orange (`--ember`) is now used only for large or decorative elements, which need 3:1. There is a skip link, visible focus rings, labelled controls and reduced-motion support.

### Anthropic coach: verified live on 2026-12-04

Run with a real `ANTHROPIC_API_KEY` (default model `claude-sonnet-5-5`) while recording the demo video:

- Question generation works for all three tracks and is specific to the role and level (for example, a payments-reliability question for "Product Engineer, Payments").
- Grading works with structured outputs, with no schema or refusal failures. 11 answers were graded at 10 to 12 seconds each. The scores spread sensibly, from 1.3 for a vague answer to 6.3 for strong ones, and the verdicts were strict and specific.
- Follow-up questions reference details from the answer. Retrying a question and the rate limiter caused no problems.
- **Not yet done:** calibration against your own weak, medium and strong answers ([COACHING.md](COACHING.md), "How to tune").

## What has NOT been verified

These paths compile and follow the documented APIs, but **have never been run against the live service**, because no keys were available.

| Path | Risk | First thing to check |
|---|---|---|
| **Supabase** (schema, sign-in, storage) | Medium. SQL, cookies, redirect URLs, the new session-counter trigger. | Sign up, do a session, sign out and in, history persists. Second user cannot see the first user's data. Delete a session and confirm the free count does not drop. |
| **Password reset and email confirmation** | Medium. Depends on Supabase email settings and the redirect allow-list. | "Forgot password?" → email → link → `/reset-password` → new password works. |
| **Account deletion with Supabase** | Medium. Needs the service-role key; cancels Stripe first. | Delete a test account; confirm the auth user and all rows are gone and the subscription is cancelled. |
| **OpenAI transcription** (`api/transcribe`) | Low. One HTTP call. | Record a 20-second answer in Chrome and in Safari. |
| **Stripe** (checkout, portal, webhook) | Medium. Webhooks are easy to misconfigure. | The test in [SETUP.md](SETUP.md), section 4. |
| **Voice in real browsers** | Medium. No microphone was available here. | Record, stop, record again within one answer; switch questions mid-recording. |

### Anthropic changes made before the first live run

- **Forced tool calls removed.** The original code forced a tool call (`tool_choice: {type: "tool"}`). Current models, including the default `claude-sonnet-5-5`, reject that with a 400, so every coach call would have failed. It now uses structured outputs (`output_config.format` with a JSON schema; `additionalProperties: false`; scores as an integer enum 1-5), still validated with zod.
- `max_tokens` raised (16 000 for grading, 4 000 for questions): current models think before answering, and that counts against the limit.
- Effort set explicitly: `medium` for grading, `low` for questions. Tune during calibration.
- The system prompt (persona + rubric) is marked for prompt caching.
- On models that support it, the server-side refusal fallback (`fallbacks: "default"`) is on, so a rare false-positive safety decline is retried on another model inside the same call rather than failing. Other models (via `ANTHROPIC_MODEL`) are called without it.
- Client timeout 45 s with one retry, to fit the 60 s route limit.

## Done from the "before real users" list

- **Free-tier deletion loophole: closed.** `profiles.sessions_started` is a lifetime counter incremented by a database trigger (users cannot update profiles), and the limit uses the larger of it and the current count. The local store keeps the same counter.
- **Rate limiting: added** to session start, next question, answer and transcription (`src/lib/ratelimit.ts`; 8/min and 150/day for AI calls, 12/min and 300/day for transcription, all configurable). Only real model calls are counted; the demo coach is free. Limits are in memory, so on serverless they apply per warm instance; move them to a shared store (Postgres or Upstash Redis) if that matters. Provider spending caps remain the hard ceiling.
- **Password reset page: added** (`/forgot-password`, `/reset-password`, and `/auth/callback` now honours `next` and `token_hash` links).
- **Email confirmation: supported in the app** (check-your-email screen with resend). Turning it on is a Supabase dashboard setting; see SETUP.md.
- **Account deletion: added**, plus a data export (`/api/account/export`), on the Account page.
- **Privacy policy and terms: added** (`/privacy`, `/terms`). They are reasonable starting templates written for this product, **not legal advice**: have them reviewed for your jurisdiction, and set `NEXT_PUBLIC_SUPPORT_EMAIL`.
- Security headers (`nosniff`, `X-Frame-Options: DENY`, referrer and permissions policies) are set in `next.config.mjs`.

## Known limitations

- **Local data is not migrated to Supabase.** They are separate stores.
- **Rate limits are per server instance** (see above).
- **Progress loads every turn for the user** and computes in memory. Fine for thousands of answers.
- **The streak uses UTC dates**, so late-evening practice in North America can count towards the next day.
- **Read-aloud uses system voices**, which vary in quality between devices.
- **Follow-ups come from the feedback of the previous answer**, one per answer.
- **Coding is approach-only.** There is no code editor or code execution.
- **No automated test suite** beyond the smoke script.

## Still to do before real users

1. Run milestones 1 to 4 with real keys (the table above), and calibrate the rubrics (COACHING.md, "How to tune").
2. Turn on email confirmation with your own SMTP provider.
3. Have the privacy policy and terms reviewed; set `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_PRO_PRICE`.
4. Set spending limits in the Anthropic and OpenAI consoles.
5. Add error monitoring (for example Sentry).
6. Run `npm audit` and update the two flagged dependencies.

## Suggested next steps, in order

1. **Get an Anthropic key and use it yourself for a week.** Everything else is secondary to finding out whether the feedback is good.
2. **Tune the rubrics and the Google profile** from what you see, and from real interviews as you do them.
3. **Set up Supabase and deploy**, so you can use it from any device.
4. **Add server transcription** if browser voice gets in the way.
5. Then Stripe, and the remaining items in "Still to do before real users".

Ideas that were deliberately left out, for later:

- A natural interviewer voice (a text-to-speech API in place of system voices).
- Timed answers and a filler-word count, using the recording.
- A weekly summary email, and reminders before your interview date.
- More company profiles.
- Full mock loops: several questions in a row with one combined write-up at the end.
- Wrapping the web app for the app stores (for example with Capacitor).
