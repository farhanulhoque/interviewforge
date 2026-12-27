import { ApiError, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { billingEnabled } from "@/lib/config";
import { appUrl, getStripe } from "@/lib/stripe";
import { getStore } from "@/lib/store";

/** POST /api/billing/portal — returns a Stripe customer-portal URL (manage or cancel). */
export const POST = route(async (req) => {
  const user = await requireUserApi();
  if (!billingEnabled()) throw new ApiError(501, "billing_not_configured", "Billing is not configured.");
  const profile = await (await getStore()).getProfile(user);
  if (!profile.stripe_customer_id) throw new ApiError(400, "no_subscription", "There is no subscription to manage.");
  const portal = await getStripe().billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${appUrl(req)}/account`,
  });
  return { url: portal.url };
});
