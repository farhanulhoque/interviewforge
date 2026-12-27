"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import type { SessionWithTurns } from "@/lib/types";

/** Starts a new session that asks a past question again. */
export function RetryButton({ turnId }: { turnId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const s = await api<SessionWithTurns>("/api/sessions", { method: "POST", json: { retry_turn_id: turnId } });
      router.push(`/session/${s.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start.");
      setBusy(false);
    }
  };
  return (
    <span className="row" style={{ gap: 6 }}>
      <button className="btn ghost sm" onClick={go} disabled={busy}>
        {busy ? <Loader2 size={14} className="spin" /> : <RotateCcw size={14} />} Retry
      </button>
      {error && (
        <span className="err small" role="alert" style={{ marginTop: 0 }}>
          {error}
        </span>
      )}
    </span>
  );
}

export function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const del = async () => {
    setBusy(true);
    try {
      await api(`/api/sessions/${sessionId}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };
  if (!confirming) {
    return (
      <button className="btn quiet sm icon" onClick={() => setConfirming(true)} aria-label="Delete session" title="Delete session">
        <Trash2 size={15} />
      </button>
    );
  }
  return (
    <span className="row" style={{ gap: 6 }}>
      <button className="btn danger-ghost sm" onClick={del} disabled={busy}>
        {busy ? "Deleting…" : "Delete"}
      </button>
      <button className="btn ghost sm" onClick={() => setConfirming(false)} disabled={busy}>
        Keep
      </button>
    </span>
  );
}

/** Sends the user to Stripe Checkout (upgrade) or the Stripe customer portal (manage). */
export function BillingButton({ kind, children }: { kind: "checkout" | "portal"; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const { url } = await api<{ url: string }>(`/api/billing/${kind}`, { method: "POST" });
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach billing.");
      setBusy(false);
    }
  };
  return (
    <div>
      <button className={kind === "checkout" ? "btn lg" : "btn ghost"} onClick={go} disabled={busy}>
        {busy && <Loader2 size={16} className="spin" />} {children}
      </button>
      {error && (
        <div className="err" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

export function ExportButton() {
  return (
    <a className="btn ghost" href="/api/account/export" download>
      <Download size={16} /> Download my data
    </a>
  );
}

/** Permanently deletes the account after the user types DELETE. */
export function DeleteAccount({ accounts }: { accounts: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const del = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/api/account", { method: "DELETE", json: { confirm: text } });
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the account.");
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button className="btn danger-ghost" onClick={() => setOpen(true)}>
        <Trash2 size={16} /> {accounts ? "Delete my account" : "Delete all local data"}
      </button>
    );
  }
  return (
    <div className="stack" style={{ maxWidth: 440 }}>
      <p className="small" style={{ display: "flex", gap: 8 }}>
        <AlertTriangle size={16} style={{ color: "var(--bad)", flexShrink: 0, marginTop: 2 }} />
        <span>
          This permanently deletes {accounts ? "your account, " : ""}every session, answer and piece of feedback
          {accounts ? ", and cancels any subscription" : ""}. It cannot be undone.
        </span>
      </p>
      <label className="field" style={{ marginBottom: 0 }}>
        <span className="label">
          Type <span className="mono">DELETE</span> to confirm
        </span>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
      </label>
      <div className="row">
        <button className="btn danger" onClick={del} disabled={busy || text !== "DELETE"}>
          {busy && <Loader2 size={16} className="spin" />} Permanently delete
        </button>
        <button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </div>
      {error && (
        <div className="err" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
