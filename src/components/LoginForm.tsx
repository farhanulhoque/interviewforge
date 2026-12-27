"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Friendlier wording for the errors people actually hit. */
function explain(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Check them, or reset your password.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. We can send the link again.";
  if (m.includes("already registered")) return "There's already an account with that email. Sign in instead.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("password should be")) return "Choose a password of at least 8 characters.";
  return message;
}

export function LoginForm({ initialError, initialMode }: { initialError: string | null; initialMode: "signin" | "signup" }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const callback = () => `${window.location.origin}/auth/callback`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback() } });
        if (error) throw error;
        if (data.session) {
          // Email confirmation is off in Supabase: signed in straight away.
          router.push("/");
          router.refresh();
        } else {
          setSentTo(email);
        }
      }
    } catch (e) {
      setError(explain(e instanceof Error ? e.message : "Something went wrong."));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!sentTo) return;
    setBusy(true);
    setError(null);
    const { error } = await createBrowserSupabase().auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: callback() },
    });
    setBusy(false);
    setError(error ? explain(error.message) : null);
  };

  const google = async () => {
    setError(null);
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback() },
    });
    if (error) setError(explain(error.message));
  };

  if (sentTo) {
    return (
      <div className="auth-box rise">
        <span className="empty-icon" style={{ width: 52, height: 52, borderRadius: 16, background: "var(--accent-soft)", color: "var(--accent-text)", display: "grid", placeItems: "center" }}>
          <MailCheck size={24} />
        </span>
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="display" style={{ fontSize: 32 }}>
            Check your email
          </h1>
          <p className="muted">
            We sent a confirmation link to <strong style={{ color: "var(--ink)" }}>{sentTo}</strong>. Open it on this
            device to finish creating your account.
          </p>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={resend} disabled={busy}>
            {busy && <Loader2 size={16} className="spin" />} Send it again
          </button>
          <button className="btn quiet" onClick={() => { setSentTo(null); setMode("signin"); }}>
            Back to sign in
          </button>
        </div>
        {error && <div className="err" role="alert">{error}</div>}
      </div>
    );
  }

  return (
    <div className="auth-box rise">
      <div className="stack" style={{ gap: 8 }}>
        <h1 className="display" style={{ fontSize: 34 }}>
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="muted">
          {mode === "signin"
            ? "Sign in to pick up where you left off."
            : "Free to start. Your sessions and scores are saved to your account."}
        </p>
      </div>

      <button type="button" className="btn ghost block oauth" onClick={google}>
        <GoogleIcon /> Continue with Google
      </button>
      <div className="or">or</div>

      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <label className="field" style={{ marginBottom: 0 }}>
          <span className="label">Email</span>
          <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span className="label">
            Password
            {mode === "signin" && (
              <Link href="/forgot-password" className="link small">
                Forgot password?
              </Link>
            )}
          </span>
          <input
            className="input"
            type="password"
            required
            minLength={mode === "signup" ? 8 : 6}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <span className="hint">At least 8 characters.</span>}
        </label>
        {error && <div className="err" role="alert" style={{ marginTop: 0 }}>{error}</div>}
        <button className="btn lg block" type="submit" disabled={busy}>
          {busy && <Loader2 size={17} className="spin" />} {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="small muted" style={{ textAlign: "center" }}>
        {mode === "signin" ? "New here? " : "Already have an account? "}
        <button type="button" className="linkbtn" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}>
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
      {mode === "signup" && (
        <p className="small faint" style={{ textAlign: "center" }}>
          By creating an account you agree to the <Link href="/terms" className="link">Terms</Link> and{" "}
          <Link href="/privacy" className="link">Privacy policy</Link>.
        </p>
      )}
    </div>
  );
}
