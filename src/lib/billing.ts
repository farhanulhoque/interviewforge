import { billingEnabled, freeSessionLimit } from "./config";
import type { Entitlements, Profile, TrackId } from "./types";
import { TRACK_IDS } from "./types";

/**
 * What a user is allowed to do. This is the only place plan rules live.
 *
 *   Free: a limited number of sessions, behavioral track only, no progress page.
 *   Pro:  unlimited sessions, all tracks, progress tracking.
 *
 * When Stripe is not configured, there is no way to pay, so nobody is limited.
 */
export const FREE_TRACKS: TrackId[] = ["behavioral"];

/**
 * `sessionsExisting` is the number of sessions the user has now. The limit is
 * checked against the larger of that and the lifetime counter on the profile,
 * so deleting sessions never gives free sessions back.
 */
export function getEntitlements(profile: Profile, sessionsExisting: number): Entitlements {
  const billing = billingEnabled();
  const sessionsUsed = Math.max(Number(profile.sessions_started) || 0, sessionsExisting);
  const pro = !billing || profile.plan === "pro";
  const limit = pro ? null : freeSessionLimit();
  return {
    plan: pro ? "pro" : "free",
    billing_enabled: billing,
    sessions_used: sessionsUsed,
    session_limit: limit,
    can_start_session: limit === null || sessionsUsed < limit,
    tracks: pro ? TRACK_IDS : FREE_TRACKS,
    progress: pro,
  };
}
