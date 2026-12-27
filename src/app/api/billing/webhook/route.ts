import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { billingEnabled } from "@/lib/config";
import { getStripe } from "@/lib/stripe";
import { getAdminStore } from "@/lib/store";

/**
 * POST /api/billing/webhook — called by Stripe, not by the browser.
 *
 * This is the only thing that can change a user's plan. The signature check
 * proves the request came from Stripe; without it anyone could upgrade themselves.
 * It does not use the standard { data } envelope because Stripe only reads the status code.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!billingEnabled() || !secret) {
    return NextResponse.json({ error: "Billing is not configured." }, { status: 501 });
  }

  let event: Stripe.Event;
  try {
    // Signature verification needs the exact raw body, so read text, not JSON.
    const body = await req.text();
    event = getStripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret);
  } catch (e) {
    console.error("[webhook] signature check failed:", e);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    const admin = getAdminStore();
    const customerId = (c: string | { id: string } | null) => (typeof c === "string" ? c : c?.id ?? null);

    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        const userId = s.client_reference_id ?? s.metadata?.user_id;
        if (userId) await admin.setPlan(userId, "pro", customerId(s.customer));
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const cust = customerId(sub.customer);
        const userId = sub.metadata?.user_id ?? (cust ? await admin.findUserIdByStripeCustomer(cust) : null);
        const active =
          event.type !== "customer.subscription.deleted" && ["active", "trialing", "past_due"].includes(sub.status);
        if (userId) await admin.setPlan(userId, active ? "pro" : "free");
        break;
      }
    }
    return NextResponse.json({ received: true });
  } catch (e) {
    // A 500 makes Stripe retry later, which is what we want if the database was briefly down.
    console.error("[webhook] handler failed:", e);
    return NextResponse.json({ error: "Webhook handler failed." }, { status: 500 });
  }
}
