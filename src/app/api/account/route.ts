import { z } from "zod";
import { ApiError, readJson, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { billingEnabled, supabaseEnabled } from "@/lib/config";
import { getStripe } from "@/lib/stripe";
import { getAdminStore, getStore } from "@/lib/store";
import { createServerSupabase } from "@/lib/supabase/server";

const Body = z.object({ confirm: z.literal("DELETE", { message: 'Type "DELETE" to confirm.' }) });

/**
 * DELETE /api/account — permanently deletes the account and everything in it.
 * Body: { "confirm": "DELETE" }.
 *
 * With Supabase: cancels any Stripe subscription, deletes the sign-in account
 * (profile, sessions and turns are removed by ON DELETE CASCADE), and signs out.
 * In local mode: wipes the local user's sessions and answers.
 */
export const DELETE = route(async (req) => {
  const user = await requireUserApi();
  Body.parse(await readJson(req));
  const store = await getStore();

  if (!supabaseEnabled()) {
    await store.deleteAllData(user.id);
    return { deleted: true };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new ApiError(
      501,
      "deletion_not_configured",
      "Account deletion needs SUPABASE_SERVICE_ROLE_KEY on the server. Contact support to delete your account."
    );
  }

  // Stop billing first, so a failure later never leaves someone paying for a deleted account.
  const profile = await store.getProfile(user);
  if (billingEnabled() && profile.stripe_customer_id) {
    const stripe = getStripe();
    const subs = await stripe.subscriptions.list({ customer: profile.stripe_customer_id, status: "all", limit: 20 });
    for (const sub of subs.data) {
      if (!["canceled", "incomplete_expired"].includes(sub.status)) await stripe.subscriptions.cancel(sub.id);
    }
  }

  await store.deleteAllData(user.id);
  await getAdminStore().deleteUser(user.id);
  await (await createServerSupabase()).auth.signOut().catch(() => undefined);
  return { deleted: true };
});
