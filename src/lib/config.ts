import type { Modes } from "./types";

/**
 * The four switches. Each optional service turns on when its environment
 * variables are present, and the app falls back to a local stand-in when not.
 * Server-only (reads secrets); never import this from a client component.
 */

export function supabaseEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function sttEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/** Billing needs real accounts, so it also requires Supabase. */
export function billingEnabled(): boolean {
  return supabaseEnabled() && Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
}

export function anthropicModel(): string {
  return process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
}

export function sttModel(): string {
  return process.env.OPENAI_STT_MODEL || "whisper-1";
}

export function freeSessionLimit(): number {
  const n = Number(process.env.FREE_SESSION_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

export function getModes(): Modes {
  return {
    ai: aiEnabled() ? "anthropic" : "demo",
    storage: supabaseEnabled() ? "supabase" : "local",
    stt: sttEnabled() ? "server" : "browser",
    billing: billingEnabled(),
  };
}
