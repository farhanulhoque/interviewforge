import { readJson, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { StartInput, startSession } from "@/lib/interview";
import { summarizeSessions } from "@/lib/progress";
import { getStore } from "@/lib/store";

/** GET /api/sessions — the user's sessions, newest first, with summary stats. */
export const GET = route(async () => {
  const user = await requireUserApi();
  const store = await getStore();
  const [sessions, turns] = await Promise.all([store.listSessions(user.id), store.listAllTurns(user.id)]);
  return summarizeSessions(sessions, turns);
});

/** POST /api/sessions — start a session and get its first question. */
export const POST = route(async (req) => {
  const user = await requireUserApi();
  const input = StartInput.parse(await readJson(req));
  return startSession(user, input);
});
