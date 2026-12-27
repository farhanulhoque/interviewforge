import { ApiError, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { getStore } from "@/lib/store";
import type { SessionWithTurns } from "@/lib/types";

/** GET /api/sessions/:id — one session with all of its turns. */
export const GET = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUserApi();
  const store = await getStore();
  const session = await store.getSession(user.id, id);
  if (!session) throw new ApiError(404, "not_found", "Session not found.");
  const result: SessionWithTurns = { ...session, turns: await store.listTurns(user.id, id) };
  return result;
});

/** DELETE /api/sessions/:id — delete a session and its turns. */
export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUserApi();
  const store = await getStore();
  await store.deleteSession(user.id, id);
  return { deleted: true };
});
