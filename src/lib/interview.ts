import { z } from "zod";
import { evaluateAnswer, generateQuestion } from "./ai";
import { ApiError } from "./api";
import { getEntitlements } from "./billing";
import { aiEnabled } from "./config";
import { weakDimensions } from "./progress";
import { rateLimit } from "./ratelimit";
import { getStore, type Store } from "./store";
import type { AppUser, SessionRow, SessionWithTurns, Turn } from "./types";
import { COMPANY_IDS, LEVELS, TRACK_IDS } from "./types";

/**
 * The interview flow: start a session, ask the next question, grade an answer.
 * API routes are thin wrappers around these three functions.
 */

export const MAX_ANSWER_CHARS = 12000;

export const StartInput = z.union([
  z.object({
    track: z.enum(TRACK_IDS),
    level: z.enum(LEVELS),
    role: z.string().trim().min(2).max(120),
    company: z.enum(COMPANY_IDS),
  }),
  // Retry a past question: copies the original session's settings.
  z.object({ retry_turn_id: z.string().min(1) }),
]);
export type StartInput = z.infer<typeof StartInput>;

/** Rate-limits calls to the real model (the demo coach costs nothing, so it is not limited). */
function limitAi(userId: string) {
  if (aiEnabled()) rateLimit(userId, "ai");
}

async function freshQuestion(store: Store, userId: string, session: Omit<SessionRow, "id" | "user_id" | "created_at">) {
  limitAi(userId);
  const [sessions, turns] = await Promise.all([store.listSessions(userId), store.listAllTurns(userId)]);
  const sameTrack = new Set(sessions.filter((s) => s.track === session.track).map((s) => s.id));
  return generateQuestion({
    track: session.track,
    level: session.level,
    role: session.role,
    company: session.company,
    avoid: turns.filter((t) => t.kind === "main" && sameTrack.has(t.session_id)).map((t) => t.question),
    weak_dimensions: weakDimensions(sessions, turns, session.track),
  });
}

export async function startSession(user: AppUser, input: StartInput): Promise<SessionWithTurns> {
  const store = await getStore();
  const [profile, used] = await Promise.all([store.getProfile(user), store.countSessions(user.id)]);
  const ent = getEntitlements(profile, used);

  let config: { track: SessionRow["track"]; level: SessionRow["level"]; role: string; company: SessionRow["company"] };
  let question: string | null = null;

  if ("retry_turn_id" in input) {
    const turn = await store.getTurn(user.id, input.retry_turn_id);
    const original = turn && (await store.getSession(user.id, turn.session_id));
    if (!turn || !original) throw new ApiError(404, "not_found", "That question could not be found.");
    config = { track: original.track, level: original.level, role: original.role, company: original.company };
    question = turn.question;
  } else {
    config = input;
  }

  if (!ent.can_start_session) {
    throw new ApiError(
      402,
      "limit_reached",
      `You have used all ${ent.session_limit} free sessions. Upgrade to keep practising.`
    );
  }
  if (!ent.tracks.includes(config.track)) {
    throw new ApiError(403, "track_locked", "That track is part of the paid plan.");
  }

  // Generate the question before creating anything, so a failed AI call
  // does not leave an empty session behind (or use up a free session).
  question ??= await freshQuestion(store, user.id, config);
  const session = await store.createSession(user.id, config);
  const turn = await store.createTurn(user.id, {
    session_id: session.id,
    parent_turn_id: null,
    kind: "main",
    question,
  });
  return { ...session, turns: [turn] };
}

export async function nextQuestion(user: AppUser, sessionId: string, followupOf: string | null): Promise<Turn> {
  const store = await getStore();
  const session = await store.getSession(user.id, sessionId);
  if (!session) throw new ApiError(404, "not_found", "Session not found.");
  const turns = await store.listTurns(user.id, sessionId);

  // If a question is already waiting for an answer, return it instead of
  // stacking up a second one (covers double-clicks and page reloads).
  const open = turns.find((t) => !t.feedback);
  if (open) return open;

  if (followupOf) {
    const parent = turns.find((t) => t.id === followupOf);
    if (!parent?.feedback) throw new ApiError(400, "bad_request", "That turn has no follow-up yet.");
    return store.createTurn(user.id, {
      session_id: sessionId,
      parent_turn_id: parent.id,
      kind: "followup",
      question: parent.feedback.followup,
    });
  }

  const question = await freshQuestion(store, user.id, session);
  return store.createTurn(user.id, { session_id: sessionId, parent_turn_id: null, kind: "main", question });
}

export const AnswerInput = z.object({
  answer: z.string().trim().min(1, "Answer is empty.").max(MAX_ANSWER_CHARS, "Answer is too long."),
  input_mode: z.enum(["typed", "voice"]).default("typed"),
});

export async function answerTurn(user: AppUser, turnId: string, input: z.infer<typeof AnswerInput>): Promise<Turn> {
  const store = await getStore();
  const turn = await store.getTurn(user.id, turnId);
  if (!turn) throw new ApiError(404, "not_found", "Question not found.");
  if (turn.feedback) throw new ApiError(409, "already_answered", "This question has already been answered.");
  const session = await store.getSession(user.id, turn.session_id);
  if (!session) throw new ApiError(404, "not_found", "Session not found.");

  // Walk up the follow-up chain so the coach sees the whole thread.
  const all = await store.listTurns(user.id, turn.session_id);
  const thread: { question: string; answer: string }[] = [];
  let parentId = turn.parent_turn_id;
  while (parentId) {
    const parent = all.find((t) => t.id === parentId);
    if (!parent) break;
    if (parent.answer) thread.unshift({ question: parent.question, answer: parent.answer });
    parentId = parent.parent_turn_id;
  }

  limitAi(user.id);
  const feedback = await evaluateAnswer({
    track: session.track,
    level: session.level,
    role: session.role,
    company: session.company,
    thread,
    question: turn.question,
    answer: input.answer,
  });
  return store.saveAnswer(user.id, turnId, { answer: input.answer, input_mode: input.input_mode, feedback });
}
