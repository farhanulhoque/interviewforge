import { ApiError, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { getEntitlements } from "@/lib/billing";
import { computeProgress } from "@/lib/progress";
import { getStore } from "@/lib/store";

/** GET /api/progress — score trends and weak areas (paid feature when billing is on). */
export const GET = route(async () => {
  const user = await requireUserApi();
  const store = await getStore();
  const [profile, sessions, turns] = await Promise.all([
    store.getProfile(user),
    store.listSessions(user.id),
    store.listAllTurns(user.id),
  ]);
  if (!getEntitlements(profile, sessions.length).progress) {
    throw new ApiError(403, "upgrade_required", "Progress tracking is part of the paid plan.");
  }
  return computeProgress(sessions, turns);
});
