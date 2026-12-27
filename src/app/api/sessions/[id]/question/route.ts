import { z } from "zod";
import { readJson, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { nextQuestion } from "@/lib/interview";

const Body = z.object({ followup_of: z.string().min(1).nullish() });

/**
 * POST /api/sessions/:id/question — ask the next question.
 * With { followup_of: turnId } it asks that turn's follow-up; otherwise a new question.
 */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUserApi();
  const body = Body.parse(await readJson(req));
  return nextQuestion(user, id, body.followup_of ?? null);
});
