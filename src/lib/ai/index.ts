import { aiEnabled } from "../config";
import { buildFeedback } from "../coach/scoring";
import type { Feedback } from "../types";
import { ApiError } from "../api";
import * as real from "./anthropic";
import * as demo from "./mock";
import type { EvaluationRequest, QuestionRequest } from "./prompts";

/**
 * The coach, as the rest of the app sees it. Chooses the real model when an
 * Anthropic key is present and the demo coach otherwise.
 */

export async function generateQuestion(req: QuestionRequest): Promise<string> {
  try {
    return aiEnabled() ? await real.generateQuestion(req) : await demo.generateQuestion(req);
  } catch (e) {
    console.error("[ai] generateQuestion failed:", e);
    throw new ApiError(502, "ai_failed", "The coach could not come up with a question. Please try again.");
  }
}

export async function evaluateAnswer(req: EvaluationRequest): Promise<Feedback> {
  try {
    const raw = aiEnabled() ? await real.evaluateAnswer(req) : await demo.evaluateAnswer(req);
    return buildFeedback(req.track, raw);
  } catch (e) {
    console.error("[ai] evaluateAnswer failed:", e);
    throw new ApiError(502, "ai_failed", "The coach could not evaluate that answer. Your answer was not lost; please try again.");
  }
}
