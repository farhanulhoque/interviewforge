# Setup: turning on the real services

Everything here is optional and can be done in any order, except that billing needs accounts. After changing `.env.local`, always **stop and restart** `npm run dev`; environment variables are only read at startup.

Dashboard menus at Anthropic, Supabase, OpenAI and Stripe change from time to time. The names below were correct when this was written; if a menu has moved, look for the same words nearby.

Contents:

1. [Real AI coach (Anthropic)](#1-real-ai-coach-anthropic)
2. [Accounts and database (Supabase)](#2-accounts-and-database-supabase)
3. [Reliable voice (OpenAI transcription)](#3-reliable-voice-openai-transcription)
4. [Billing (Stripe)](#4-billing-stripe)
5. [Deploying (Vercel)](#5-deploying-vercel)

---

## 1. Real AI coach (Anthropic)

**What it does:** replaces the demo coach with Claude for both questions and feedback.

1. Go to <https://console.anthropic.com> and create an account.
2. Add credit under **Billing**. A session of a few questions costs a few cents, so the minimum top-up goes a long way.
3. Under **API Keys**, create a key and copy it (it starts with `sk-ant-`).
4. Put it in `.env.local`:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

5. Restart the server. The yellow "Demo coach" banner disappears, and **Account → Setup status** shows the model name.

**Choosing the model.** The default is `claude-sonnet-5-5`. To use a different one, set `ANTHROPIC_MODEL` in `.env.local`. If you get an error mentioning the model after a while (model names are retired over time), check the current names at <https://docs.claude.com> and set `ANTHROPIC_MODEL`.

**Why the key is safe.** It is only ever read by server code (`src/lib/ai/anthropic.ts`). It has no `NEXT_PUBLIC_` prefix, so Next.js never includes it in what is sent to the browser.

---

## 2. Accounts and database (Supabase)

**What it does:** adds sign-in (email and Google) and moves data from the local file to Postgres. Required before deploying.

Note that **local data is not migrated**. Sessions in `.data/db.json` stay there; with Supabase on, you start with an empty account.

### Create the project

1. Go to <https://supabase.com>, create a project, and wait for it to finish setting up.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. This creates three tables (`profiles`, `sessions`, `turns`), the security rules, a trigger that creates a profile whenever someone signs up, and a trigger that counts sessions started (the lifetime counter behind the free-tier limit). It is safe to run more than once, and re-running it upgrades an older database.

### Copy the keys

In **Project Settings → API** (or **API Keys**), copy three values into `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...     # the "anon" / "publishable" key
SUPABASE_SERVICE_ROLE_KEY=...         # the "service_role" / "secret" key
```

The two keys are very different:

- The **anon / publishable** key is designed to be public. It can only do what the security rules allow for the signed-in user.
- The **service role / secret** key bypasses every security rule. It is used in exactly two places (the Stripe webhook, and deleting an account from the Account page), and must never get a `NEXT_PUBLIC_` prefix. Without it, everything works except those two.

### Configure sign-in

1. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000`
   - **Redirect URLs**: add `http://localhost:3000/**` (the wildcard matters: password-reset links come back to `/auth/callback?next=/reset-password`, and an exact-match entry without the query string can be rejected)
2. **Email sign-up.** By default Supabase emails a confirmation link, and its built-in email sender is heavily rate-limited (a few emails per hour). For local development, the simplest thing is to turn off **Confirm email** under **Authentication → Providers → Email**. Turn it back on, with your own SMTP provider (**Authentication → Emails → SMTP Settings**), before real users arrive. The app handles both settings: with confirmation on, sign-up shows a "check your email" screen with a resend button, and the link lands on `/auth/callback`.
3. **Password reset** works out of the box: "Forgot password?" on the sign-in page emails a link that signs the user in and opens `/reset-password`. It uses the same email sender, so it is rate-limited until you add SMTP.
4. **Google sign-in (optional).** Under **Authentication → Providers → Google**, Supabase shows a callback URL. In the Google Cloud Console, create an OAuth client (type "Web application"), add that callback URL as an authorised redirect URI, and paste the client ID and secret back into Supabase. Until you do this, the "Continue with Google" button will show an error; email sign-in works without it.

Restart the server. You are redirected to `/login`; create an account and you are in.

### How the security works

Every table has row-level security: a rule inside the database that says a user can only read and write rows where `user_id` is their own id. The app also filters by user id in every query, so there are two independent layers.

One rule is deliberately missing: users have **no permission to update their own profile row**. The `plan` column lives there, and if users could update it they could make themselves Pro from the browser console. Only the Stripe webhook, using the service role key, can change it.

---

## 3. Reliable voice (OpenAI transcription)

**What it does:** the microphone records your answer and the server transcribes it when you press stop. Works in Chrome, Edge, Safari and Firefox. Without it, the app uses the browser's built-in recognition, which shows live text but is only dependable in Chrome and Edge.

Anthropic does not offer a transcription API, which is why this uses a second provider.

1. Go to <https://platform.openai.com>, create an account and add credit.
2. Create an API key and add it to `.env.local`:

   ```
   OPENAI_API_KEY=sk-...
   ```

3. Restart. **Account → Setup status** shows "Server transcription".

The default model is `whisper-1`, which costs well under a cent per minute of audio. Set `OPENAI_STT_MODEL` to use a different one.

**Reading questions aloud** needs no setup. Click the speaker icon on a question; it uses the voices built into your browser and operating system, and remembers your choice on that device.

**Microphone permission.** Browsers only allow microphone access on `localhost` or on `https://` sites. Both local development and a Vercel deployment qualify.

---

## 4. Billing (Stripe)

**What it does:** turns on the free tier (3 sessions, behavioral only, no progress page) and the paid plan. With billing off, nobody is limited. Requires Supabase.

Do all of this in Stripe's **test mode** first.

### Create the product

1. In the Stripe dashboard, **Product catalog → Add product**. Name it (for example "InterviewForge Pro") and add a **recurring** monthly price.
2. Copy the **price ID** (starts with `price_`).
3. **Developers → API keys**: copy the **secret key** (starts with `sk_test_`).
4. **Settings → Billing → Customer portal**: open it and save, which activates the portal that the "Manage subscription" button uses.

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PRICE_ID=price_...
```

### Connect the webhook

The webhook is how Stripe tells the app that someone paid. Without it, payments succeed but accounts never upgrade.

**Locally**, install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run, in a second terminal:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/billing/webhook
```

It prints a signing secret starting with `whsec_`. Add it and restart:

```
STRIPE_WEBHOOK_SECRET=whsec_...
```

Make sure `SUPABASE_SERVICE_ROLE_KEY` is also set; the webhook needs it to change a user's plan.

### Test it

1. Sign in, start sessions until you reach the limit (or go straight to **Account**).
2. Click **Upgrade to Pro** and pay with the test card `4242 4242 4242 4242`, any future expiry date, any CVC.
3. You land back on the Account page. Within a few seconds (refresh once) the plan shows **Pro**.
4. Click **Manage subscription**, cancel, and confirm the plan returns to Free when the subscription ends.

### Changing the rules

- Free session count: `FREE_SESSION_LIMIT` in `.env.local` (default 3).
- Which tracks are free, and whether progress is paid: `src/lib/billing.ts`. That file is the only place plan rules live.
- Price: change it in Stripe; the app never hard-codes an amount.

---

## 5. Deploying (Vercel)

Local-file storage does not work on Vercel (its filesystem is read-only and not shared between requests), so **set up Supabase first**.

1. Push the project to a GitHub repository. `.env.local` and `.data` are already in `.gitignore`; never commit them.
2. At <https://vercel.com>, **Add New → Project**, and import the repository. The defaults are correct for Next.js.
3. Under **Environment Variables**, add everything from your `.env.local`, plus:

   ```
   NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
   ```

4. Deploy.
5. In Supabase **Authentication → URL Configuration**, change **Site URL** to your production URL and add `https://your-app.vercel.app/auth/callback` to **Redirect URLs** (keep the localhost one for development).
6. For Stripe in production: in **Developers → Webhooks**, add an endpoint `https://your-app.vercel.app/api/billing/webhook` listening for `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`. Put that endpoint's signing secret in Vercel as `STRIPE_WEBHOOK_SECRET`. When you go live, switch to live-mode keys and a live-mode price ID.

**Request time limits.** Grading an answer takes several seconds. The answer and transcription routes ask for up to 60 seconds (`maxDuration`); if your Vercel plan caps functions lower than that, very long answers may time out.

Also set `NEXT_PUBLIC_SUPPORT_EMAIL` (shown on the privacy and terms pages) and `NEXT_PUBLIC_PRO_PRICE` (shown on the landing page; keep it equal to your Stripe price).

**Before letting strangers in**, read the "Before real users" list in [STATUS.md](STATUS.md).
