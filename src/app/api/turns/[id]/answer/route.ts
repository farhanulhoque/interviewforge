import { readJson, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { AnswerInput, answerTurn } from "@/lib/interview";

// Grading a long answer can take a while; allow up to 60s on Vercel.
export const maxDuration = 60;

/** POST /api/turns/:id/answer — submit an answer and get feedback. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUserApi();
  const input = AnswerInput.parse(await readJson(req));
  return answerTurn(user, id, input);
});
