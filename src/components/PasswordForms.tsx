"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, MailCheck } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";

/** Step 1: ask for the email and send a reset link. */
export function ForgotPasswordForm({ initialError }: { initialError: string | null }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createBrowserSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    // Say the same thing whether or not the account exists, so this can't be used to probe for emails.
    if (error && !/not found|no user/i.test(error.message)) setError(error.message);
    else setSent(true);
  };

  if (sent) {
    return (
      <div className="auth-box rise">
        <MailCheck size={30} style={{ color: "var(--accent)" }} />
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="display" style={{ fontSize: 32 }}>
            Check your email
          </h1>
          <p className="muted">
            If there's an account for <strong style={{ color: "var(--ink)" }}>{email}</strong>, a link to choose a new
            password is on its way. It expires in an hour.
          </p>
        </div>
        <Link href="/login" className="btn ghost">
          <ArrowLeft size={16} /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form className="auth-box rise" onSubmit={submit}>
      <div className="stack" style={{ gap: 8 }}>
        <h1 className="display" style={{ fontSize: 32 }}>
          Reset your password
        </h1>
        <p className="muted">Enter your email and we'll send you a link to choose a new one.</p>
      </div>
      <label className="field" style={{ marginBottom: 0 }}>
        <span className="label">Email</span>
        <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {error && <div className="err" role="alert" style={{ marginTop: 0 }}>{error}</div>}
      <button className="btn lg block" type="submit" disabled={busy}>
        {busy && <Loader2 size={17} className="spin" />} Send reset link
      </button>
      <Link href="/login" className="link small" style={{ justifySelf: "center" }}>
        Back to sign in
      </Link>
    </form>
  );
}

/** Step 2: reached from the emailed link (already signed in by the callback). Set the new password. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await createBrowserSupabase().auth.updateUser({ password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <form className="auth-box rise" onSubmit={submit}>
      <KeyRound size={30} style={{ color: "var(--accent)" }} />
      <div className="stack" style={{ gap: 8 }}>
        <h1 className="display" style={{ fontSize: 32 }}>
          Choose a new password
        </h1>
        <p className="muted">At least 8 characters. You'll stay signed in afterwards.</p>
      </div>
      <label className="field" style={{ marginBottom: 0 }}>
        <span className="label">New password</span>
        <input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <label className="field" style={{ marginBottom: 0 }}>
        <span className="label">Confirm it</span>
        <input className="input" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </label>
      {error && <div className="err" role="alert" style={{ marginTop: 0 }}>{error}</div>}
      <button className="btn lg block" type="submit" disabled={busy}>
        {busy && <Loader2 size={17} className="spin" />} Save password
      </button>
    </form>
  );
}
