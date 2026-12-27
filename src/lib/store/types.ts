import type { AppUser, CompanyId, Feedback, InputMode, Level, Plan, Profile, SessionRow, TrackId, Turn } from "../types";

/**
 * The storage contract. The app only ever talks to this interface, so the
 * local JSON store and the Supabase store are interchangeable.
 *
 * Every method that reads or writes user data takes the user id, and both
 * implementations filter on it. In Supabase, row-level security enforces the
 * same rule a second time inside the database.
 */
export interface Store {
  /** Returns the user's profile, creating it on first use. */
  getProfile(user: AppUser): Promise<Profile>;

  createSession(
    userId: string,
    input: { track: TrackId; level: Level; role: string; company: CompanyId }
  ): Promise<SessionRow>;
  listSessions(userId: string): Promise<SessionRow[]>;
  getSession(userId: string, id: string): Promise<SessionRow | null>;
  countSessions(userId: string): Promise<number>;
  deleteSession(userId: string, id: string): Promise<void>;

  createTurn(
    userId: string,
    input: { session_id: string; parent_turn_id: string | null; kind: "main" | "followup"; question: string }
  ): Promise<Turn>;
  getTurn(userId: string, id: string): Promise<Turn | null>;
  listTurns(userId: string, sessionId: string): Promise<Turn[]>;
  /** Every turn for the user, oldest first. Used for progress and question history. */
  listAllTurns(userId: string): Promise<Turn[]>;
  /** Removes every session and turn the user has (and, locally, the profile). */
  deleteAllData(userId: string): Promise<void>;
  saveAnswer(
    userId: string,
    turnId: string,
    input: { answer: string; input_mode: InputMode; feedback: Feedback }
  ): Promise<Turn>;
}

/** Privileged operations used only by the Stripe webhook (no user session). */
export interface AdminStore {
  setPlan(userId: string, plan: Plan, stripeCustomerId?: string | null): Promise<void>;
  findUserIdByStripeCustomer(customerId: string): Promise<string | null>;
  /** Deletes the sign-in account. Profile, sessions and turns go with it (ON DELETE CASCADE). */
  deleteUser(userId: string): Promise<void>;
}
