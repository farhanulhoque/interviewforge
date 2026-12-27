# API reference

All routes live under `src/app/api/`. All require a signed-in user (in local mode, the local user is always signed in), except the Stripe webhook.

## Response envelope

Every route (except the webhook) returns one of:

```json
{ "data": ... }
```

```json
{ "error": { "code": "bad_request", "message": "Human-readable explanation." } }
```

In the browser, call routes through `api()` in `src/lib/client.ts`, which returns the `data` or throws a `ClientError` carrying `code`, `message` and `status`.

Common error codes:

| Status | Code | Meaning |
|---|---|---|
| 400 | `bad_request` | The body failed validation |
| 401 | `unauthorized` | Not signed in |
| 402 | `limit_reached` | Free session limit used up |
| 403 | `track_locked` / `upgrade_required` | Feature is on the paid plan |
| 404 | `not_found` | No such session or turn (or it belongs to someone else) |
| 409 | `already_answered` | The turn already has an answer |
| 429 | `rate_limited` | Too many AI or transcription calls; wait and retry (see `src/lib/ratelimit.ts`) |
| 501 | `stt_not_configured` / `billing_not_configured` | That switch is off |
| 502 | `ai_failed` / `stt_failed` / `stripe_failed` | An outside service failed; safe to retry |
| 500 | `internal` | A bug; details are in the server terminal |

The data types named below are defined in `src/lib/types.ts` and `src/lib/progress.ts`.

## Routes

### `GET /api/me`

Returns `{ user, entitlements, modes }`: who is signed in, what their plan allows, and which switches are on.

### `GET /api/sessions`

Returns `SessionSummary[]`, newest first. Each is a session plus `answered` (count), `avg` (average overall score, or null) and `first_question`.

### `POST /api/sessions`

Starts a session and asks its first question. Body is one of:

```json
{ "track": "behavioral", "level": "Senior", "company": "google", "role": "Software Engineer" }
```

```json
{ "retry_turn_id": "<turn id>" }
```

The second form starts a new session that re-asks a past question, copying the original session's settings.

Returns `SessionWithTurns` (the session with a `turns` array holding the first question). Enforces the free session limit and track access.

### `GET /api/sessions/:id`

Returns `SessionWithTurns` with every turn, oldest first.

### `DELETE /api/sessions/:id`

Deletes the session and its turns. Returns `{ "deleted": true }`.

### `POST /api/sessions/:id/question`

Asks the next question. Body:

```json
{ "followup_of": "<turn id>" }
```

With `followup_of`, the new question is that turn's stored follow-up and the new turn is linked to it. With an empty body (`{}`), a fresh question is generated.

Returns the new `Turn`. If the session already has an unanswered question, that turn is returned and nothing new is created.

### `POST /api/turns/:id/answer`

Submits an answer and returns feedback. Body:

```json
{ "answer": "…", "input_mode": "typed" }
```

`input_mode` is `"typed"` or `"voice"` and defaults to `"typed"`. The answer must be 1 to 12,000 characters.

Returns the updated `Turn`, with `answer`, `feedback` and `overall` filled in. If grading fails, the turn is left unanswered and can be submitted again.

### `GET /api/progress`

Returns `ProgressData`: totals, the per-answer `trend`, per-track dimension averages (`tracks`), the weakest areas (`focus`) and questions to redo (`resurface`). Returns 403 `upgrade_required` on the free plan when billing is on.

### `POST /api/transcribe`

Body is `multipart/form-data` with one file field named `audio` (webm, ogg or mp4, up to 24 MB). Returns `{ "text": "…" }`. Returns 501 when `OPENAI_API_KEY` is not set.

### `POST /api/billing/checkout`

Returns `{ "url": "…" }`, a Stripe Checkout link for the paid plan. Redirect the browser to it.

### `POST /api/billing/portal`

Returns `{ "url": "…" }`, a link to Stripe's customer portal for managing or cancelling. Requires an existing subscription.

### `POST /api/billing/webhook`

Called by Stripe only. Verifies the `stripe-signature` header against `STRIPE_WEBHOOK_SECRET`, then:

| Event | Effect |
|---|---|
| `checkout.session.completed` | Sets the user's plan to `pro` and stores their Stripe customer id |
| `customer.subscription.updated` | `pro` while the status is active, trialing or past due; otherwise `free` |
| `customer.subscription.deleted` | Sets the plan to `free` |

This route does not use the standard envelope; Stripe only reads the status code. A 500 makes Stripe retry later.

## Non-API routes

| Route | Purpose |
|---|---|
| `GET /auth/callback?code=…` | Completes Google sign-in or an email confirmation link, then redirects to `/` |
| `POST /auth/signout` | Signs out and redirects to `/login` |

### `GET /api/account/export`

Downloads everything stored for the user (profile, sessions, turns) as one JSON file (`Content-Disposition: attachment`). On success this is the raw file, not the `{ data }` envelope; errors use the standard `{ error }` shape.

### `DELETE /api/account`

Body: `{ "confirm": "DELETE" }`. Permanently deletes the account. With Supabase: cancels any Stripe subscription, deletes every session and turn, deletes the sign-in user with the service-role key (needs `SUPABASE_SERVICE_ROLE_KEY`, otherwise `501 deletion_not_configured`), and signs out. In local mode: deletes the local user's sessions and turns. Returns `{ "deleted": true }`.
