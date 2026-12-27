import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile, SessionRow, Turn } from "../types";
import type { AdminStore, Store } from "./types";

/**
 * Supabase store. The tables are defined in supabase/schema.sql.
 *
 * `makeSupabaseStore` is given a client that carries the signed-in user's
 * session, so every query runs under row-level security as that user.
 * `makeAdminStore` is given a service-role client that bypasses RLS and is
 * used only by the Stripe webhook.
 */

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Supabase ${what} failed: ${res.error.message}`);
  return res.data as T;
}

export function makeSupabaseStore(db: SupabaseClient): Store {
  return {
    async getProfile(user) {
      const found = check(
        await db.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>(),
        "profile lookup"
      );
      if (found) return found;
      // Normally created by the database trigger on sign-up; this covers
      // accounts that existed before the trigger was installed.
      return check(
        await db.from("profiles").insert({ id: user.id, email: user.email }).select("*").single<Profile>(),
        "profile creation"
      );
    },

    async createSession(userId, input) {
      return check(
        await db.from("sessions").insert({ user_id: userId, ...input }).select("*").single<SessionRow>(),
        "session creation"
      );
    },

    async listSessions(userId) {
      return check(
        await db
          .from("sessions")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .returns<SessionRow[]>(),
        "session list"
      );
    },

    async getSession(userId, id) {
      return check(
        await db.from("sessions").select("*").eq("id", id).eq("user_id", userId).maybeSingle<SessionRow>(),
        "session lookup"
      );
    },

    async countSessions(userId) {
      const res = await db.from("sessions").select("id", { count: "exact", head: true }).eq("user_id", userId);
      if (res.error) throw new Error(`Supabase session count failed: ${res.error.message}`);
      return res.count ?? 0;
    },

    async deleteSession(userId, id) {
      // Turns are removed by the ON DELETE CASCADE foreign key.
      const res = await db.from("sessions").delete().eq("id", id).eq("user_id", userId);
      if (res.error) throw new Error(`Supabase session delete failed: ${res.error.message}`);
    },

    async createTurn(userId, input) {
      return check(
        await db.from("turns").insert({ user_id: userId, ...input }).select("*").single<Turn>(),
        "turn creation"
      );
    },

    async getTurn(userId, id) {
      return check(
        await db.from("turns").select("*").eq("id", id).eq("user_id", userId).maybeSingle<Turn>(),
        "turn lookup"
      );
    },

    async listTurns(userId, sessionId) {
      return check(
        await db
          .from("turns")
          .select("*")
          .eq("session_id", sessionId)
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .returns<Turn[]>(),
        "turn list"
      );
    },

    async listAllTurns(userId) {
      return check(
        await db
          .from("turns")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .limit(5000)
          .returns<Turn[]>(),
        "turn list"
      );
    },

    async deleteAllData(userId) {
      const res = await db.from("sessions").delete().eq("user_id", userId);
      if (res.error) throw new Error(`Supabase data delete failed: ${res.error.message}`);
    },

    async saveAnswer(userId, turnId, input) {
      return check(
        await db
          .from("turns")
          .update({
            answer: input.answer,
            input_mode: input.input_mode,
            feedback: input.feedback,
            overall: input.feedback.overall,
            answered_at: new Date().toISOString(),
          })
          .eq("id", turnId)
          .eq("user_id", userId)
          .select("*")
          .single<Turn>(),
        "answer save"
      );
    },
  };
}

export function makeAdminStore(admin: SupabaseClient): AdminStore {
  return {
    async setPlan(userId, plan, stripeCustomerId) {
      const patch: Record<string, unknown> = { plan };
      if (stripeCustomerId !== undefined) patch.stripe_customer_id = stripeCustomerId;
      const res = await admin.from("profiles").update(patch).eq("id", userId);
      if (res.error) throw new Error(`Supabase plan update failed: ${res.error.message}`);
    },

    async findUserIdByStripeCustomer(customerId) {
      const res = await admin
        .from("profiles")
        .select("id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle<{ id: string }>();
      if (res.error) throw new Error(`Supabase customer lookup failed: ${res.error.message}`);
      return res.data?.id ?? null;
    },

    async deleteUser(userId) {
      const res = await admin.auth.admin.deleteUser(userId);
      if (res.error) throw new Error(`Supabase account delete failed: ${res.error.message}`);
    },
  };
}
