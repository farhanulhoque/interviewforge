# Troubleshooting

**First rule:** an error message on screen is a summary. The real cause is usually in one of two places:

- the **terminal** running `npm run dev` (server errors are logged there with a `[api]`, `[ai]`, `[transcribe]` or `[webhook]` prefix);
- the browser's **DevTools → Network** tab. Click the failed request and read its response body, which has an `error.code` and `error.message`.

**Second rule:** after editing `.env.local`, restart the server. Variables are read once, at startup.

The **Account** page shows which services the running server thinks are switched on. If it disagrees with what you expect, the variable name is misspelt, the file is not called exactly `.env.local`, or the server was not restarted.

## Starting up

**`npm install` fails or `npm run dev` says "next is not recognized".**
Check `node -v` shows 20 or higher. Delete `node_modules` and run `npm install` again.

**"Port 3000 is in use".**
Another copy is already running. Close it, or run `npm run dev -- -p 3001`.

**The page loads without styling or fonts look plain.**
Fonts come from Google Fonts and need an internet connection; without one the app falls back to system fonts and still works. If there is no styling at all, stop the server, delete the `.next` folder and start again.

## The coach

**Still seeing "Demo coach" after adding a key.**
The variable must be named exactly `ANTHROPIC_API_KEY`, with no quotes or spaces around the value, in `.env.local` in the project's top folder. Restart the server.

**"The coach could not come up with a question" or "could not evaluate that answer".**
Look in the terminal for the line starting `[ai]`. Usual causes:

| Terminal says | Cause |
|---|---|
| `401` / `authentication_error` | The key is wrong or was revoked |
| `credit balance is too low` | Add credit in the Anthropic console |
| `404` / `not_found_error` mentioning the model | The model name is not available; set `ANTHROPIC_MODEL` to a current one |
| `429` / `rate_limit_error` | Too many requests; wait a minute |
| `529` / `overloaded_error` | Anthropic is busy; retry shortly |
| `Model did not call …` or a zod error | The model returned something malformed; retry. If it recurs, note which answer caused it |

Your answer is never lost when grading fails: it stays in the box, and you can press the button again.

**Scores feel too generous or too harsh.**
That is a rubric and prompt question, not a bug. See "How to tune" in [COACHING.md](COACHING.md).

## Voice

**The microphone button is missing.**
The browser supports neither recording nor speech recognition. Use Chrome or Edge, or set `OPENAI_API_KEY` to use server transcription in any modern browser.

**"Microphone access was blocked".**
Click the padlock or site-settings icon in the address bar and allow the microphone, then reload. On Windows, also check **Settings → Privacy & security → Microphone**.

**Browser mode: text stops appearing, or is inaccurate.**
The built-in recognition is the weak option; that is why server transcription exists. It only works reliably in Chrome and Edge, and needs an internet connection.

**Server mode: "Transcription failed".**
Look for `[transcribe] OpenAI error` in the terminal. A 401 means a bad key; a 429 usually means no credit on the OpenAI account.

**Questions are not read aloud.**
Click the speaker icon on the question card so it is highlighted. Some browsers will not speak until you have clicked something on the page. Voice quality depends on the voices installed on your system.

## Supabase and sign-in

**"relation public.profiles does not exist" (or sessions, or turns).**
`supabase/schema.sql` has not been run in this project. Run it in the SQL Editor.

**"new row violates row-level security policy".**
The request reached the database without a signed-in user, or with a `user_id` that is not theirs. Sign out and in again. If it persists, re-run `schema.sql` to restore the policies.

**Signing up says to check email, but nothing arrives.**
Supabase's built-in email sender allows only a few emails per hour. For development, turn off **Confirm email** (Authentication → Providers → Email). For production, configure your own SMTP provider.

**Google sign-in returns to the login page with an error.**
The redirect URLs do not match. `http://localhost:3000/auth/callback` (and your production equivalent) must be listed under Authentication → URL Configuration → Redirect URLs, and Supabase's own callback URL must be listed in the Google OAuth client.

**Signed in, but sent back to `/login` straight away.**
Cookies are not being kept. Use `http://localhost:3000` consistently (not `127.0.0.1` in one tab and `localhost` in another).

**My local sessions vanished after turning on Supabase.**
They are still in `.data/db.json`. Local and Supabase data are separate; remove the Supabase variables to see the local data again.

## Billing

**Paid in test mode, but the plan still says Free.**
The webhook did not arrive or failed. Check, in order:

1. `stripe listen --forward-to localhost:3000/api/billing/webhook` is running in a second terminal.
2. `STRIPE_WEBHOOK_SECRET` matches the `whsec_…` value that command printed (it changes when you log in again).
3. `SUPABASE_SERVICE_ROLE_KEY` is set.
4. The terminal for a `[webhook]` error line.

**"Invalid signature" in the webhook.**
The signing secret is wrong for the environment. The Stripe CLI and each dashboard endpoint all have different secrets.

**"There is no subscription to manage".**
The account has no Stripe customer id, which means the webhook never processed a checkout for it.

**No limits apply even though Stripe keys are set.**
Billing only switches on when Supabase is also configured and both `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID` are present. Check the Account page.

## Data

**Start over locally.** Stop the server and delete `.data`.

**`.data/db.json` is corrupted** (for example the machine lost power mid-write). The server will log a JSON parse error. Fix the file by hand or delete it.

## Deployment

**Works locally, 500 errors on Vercel.**
Almost always a missing environment variable. Compare Vercel's list with your `.env.local`, then redeploy; variables only take effect on a new deployment.

**Errors mentioning `.data` or a read-only file system on Vercel.**
The Supabase variables are missing, so the app is trying to use local-file storage, which cannot work there.
