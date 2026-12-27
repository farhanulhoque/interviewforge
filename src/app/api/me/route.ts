import { route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { getEntitlements } from "@/lib/billing";
import { getModes } from "@/lib/config";
import { getStore } from "@/lib/store";

/** GET /api/me — who is signed in, what they can do, and which services are on. */
export const GET = route(async () => {
  const user = await requireUserApi();
  const store = await getStore();
  const [profile, used] = await Promise.all([store.getProfile(user), store.countSessions(user.id)]);
  return { user, entitlements: getEntitlements(profile, used), modes: getModes() };
});
