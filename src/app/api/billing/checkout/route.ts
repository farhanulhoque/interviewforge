import { ApiError, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { billingEnabled } from "@/lib/config";
import { appUrl, getStripe } from "@/lib/stripe";
import { getStore } from "@/lib/store";

/** POST /api/billing/checkout — returns a Stripe Checkout URL for the paid plan. */
export const POST = route(async (req) => {
  const user = await requireUserApi();
  if (!billingEnabled()) throw new ApiError(501, "billing_not_configured", "Billing is not configured.");
  const profile = await (await getStore()).getProfile(user);
  const base = appUrl(req);

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
    success_url: `${base}/account?upgraded=1`,
    cancel_url: `${base}/account`,
    // user_id is how the webhook knows which account to upgrade.
    client_reference_id: user.id,
    metadata: { user_id: user.id },
    subscription_data: { metadata: { user_id: user.id } },
    ...(profile.stripe_customer_id ? { customer: profile.stripe_customer_id } : { customer_email: user.email }),
    allow_promotion_codes: true,
  });
  if (!session.url) throw new ApiError(502, "stripe_failed", "Stripe did not return a checkout link.");
  return { url: session.url };
});
