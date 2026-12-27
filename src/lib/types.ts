/**
 * Shared types. These are the single source of truth for the shape of data
 * that crosses the server/client boundary and that is stored in the database.
 * Field names are snake_case so they match the Postgres columns one-to-one.
 */

export type TrackId = "behavioral" | "coding" | "system";
export type Level = "New grad" | "Mid-level" | "Senior" | "Staff";
export type CompanyId = "google" | "generic";
export type Plan = "free" | "pro";
export type InputMode = "typed" | "voice";

export const TRACK_IDS: TrackId[] = ["behavioral", "coding", "system"];
export const LEVELS: Level[] = ["New grad", "Mid-level", "Senior", "Staff"];
export const COMPANY_IDS: CompanyId[] = ["google", "generic"];

export interface AppUser {
  id: string;
  email: string;
}

export interface Profile {
  id: string;
  email: string;
  plan: Plan;
  stripe_customer_id: string | null;
  /**
   * Lifetime count of sessions this user has started. Only ever goes up
   * (deleting a session does not lower it), so the free limit cannot be reset.
   */
  sessions_started: number;
  created_at: string;
}

export interface SessionRow {
  id: string;
  user_id: string;
  track: TrackId;
  level: Level;
  role: string;
  company: CompanyId;
  created_at: string;
}

/** One rubric dimension, scored 1-5 by the coach. */
export interface DimensionScore {
  id: string;
  label: string;
  score: number;
  note: string;
}

export interface Feedback {
  /** 0-10, computed on the server from the dimension scores (never by the model). */
  overall: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  /** How a strong candidate would have answered. */
  sharper: string;
  /** The probing follow-up a real interviewer would ask next. */
  followup: string;
  dimensions: DimensionScore[];
}

/**
 * A turn is one question plus (once answered) its answer and feedback.
 * Follow-ups point at the turn they follow via parent_turn_id, which is how
 * the coach gets the whole thread as context.
 */
export interface Turn {
  id: string;
  session_id: string;
  user_id: string;
  parent_turn_id: string | null;
  kind: "main" | "followup";
  question: string;
  answer: string | null;
  input_mode: InputMode | null;
  feedback: Feedback | null;
  overall: number | null;
  created_at: string;
  answered_at: string | null;
}

export interface SessionWithTurns extends SessionRow {
  turns: Turn[];
}

export interface Entitlements {
  plan: Plan;
  /** False when Stripe is not configured: no limits apply at all. */
  billing_enabled: boolean;
  sessions_used: number;
  /** null = unlimited */
  session_limit: number | null;
  can_start_session: boolean;
  tracks: TrackId[];
  progress: boolean;
}

/** Which optional services are switched on. Sent to the client by /api/me. */
export interface Modes {
  ai: "anthropic" | "demo";
  storage: "supabase" | "local";
  stt: "server" | "browser";
  billing: boolean;
}

/** Every API route responds with exactly one of these two envelopes. */
export type ApiOk<T> = { data: T };
export type ApiFail = { error: { code: string; message: string } };
