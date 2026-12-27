import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { anthropicModel } from "../config";
import { TRACKS } from "../coach/rubrics";
import type { RawEvaluation } from "../coach/scoring";
import {
  evaluationSystemPrompt,
  evaluationUserPrompt,
  questionSystemPrompt,
  questionUserPrompt,
  type EvaluationRequest,
  type QuestionRequest,
} from "./prompts";

/**
 * The real coach. Runs only on the server, so the API key never reaches the
 * browser.
 *
 * Both calls use structured outputs (`output_config.format` with a JSON
 * schema), so the reply is guaranteed to be JSON in the requested shape.
 * (Forcing a tool call with `tool_choice: {type: "tool"}` is rejected with a
 * 400 by current models such as claude-sonnet-5-5, which is why this does not
 * use tools.) The parsed result is still validated with zod before anything
 * is stored.
 *
 * The system prompt is marked for prompt caching: it holds the persona and the
 * full rubric, which is identical across a user's answers on the same track.
 */

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // The answer route allows 60 s on Vercel. One retry on a transient error
  // (429 / 5xx / network) fits inside that; more would not.
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 45_000, maxRetries: 1 });
  return client;
}

/**
 * Models that accept the server-side refusal fallback. On these, a rare
 * false-positive safety decline is retried on a suitable model inside the
 * same call instead of failing the request. Other models are called without it.
 */
const FALLBACK_MODELS = new Set(["claude-sonnet-5-5", "claude-opus-5-5", "claude-opus-5", "claude-fable-5-1", "claude-fable-5-2"]);

type Effort = "low" | "medium" | "high";

async function callJson(opts: {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  maxTokens: number;
  effort: Effort;
}): Promise<unknown> {
  const model = anthropicModel();
  const fallback = FALLBACK_MODELS.has(model);
  const res = await getClient().beta.messages.create({
    model,
    max_tokens: opts.maxTokens,
    ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: opts.user }],
    output_config: { effort: opts.effort, format: { type: "json_schema", schema: opts.schema } },
  });

  if (res.stop_reason === "refusal") throw new Error("Model declined the request (stop_reason: refusal)");
  if (res.stop_reason === "max_tokens") throw new Error("Model ran out of tokens before finishing");

  // If a fallback ran, only the text after the last switch point is the answer.
  const lastSwitch = res.content.map((b) => b.type).lastIndexOf("fallback" as (typeof res.content)[number]["type"]);
  const text = res.content
    .slice(lastSwitch + 1)
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("");
  if (!text.trim()) throw new Error(`Model returned no text (stop_reason: ${res.stop_reason})`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Model returned text that is not valid JSON");
  }
}

const QuestionOut = z.object({ question: z.string().min(10) });

export async function generateQuestion(req: QuestionRequest): Promise<string> {
  const out = await callJson({
    system: questionSystemPrompt(req),
    user: questionUserPrompt(req),
    schema: {
      type: "object",
      properties: {
        question: { type: "string", description: "The interview question, exactly as it would be spoken." },
      },
      required: ["question"],
      additionalProperties: false,
    },
    maxTokens: 4000,
    effort: "low",
  });
  return QuestionOut.parse(out).question.trim();
}

const EvaluationOut = z.object({
  dimensions: z.array(z.object({ id: z.string(), score: z.number(), note: z.string() })),
  verdict: z.string().min(1),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  sharper: z.string().min(1),
  followup: z.string().min(1),
});

export async function evaluateAnswer(req: EvaluationRequest): Promise<RawEvaluation> {
  const ids = TRACKS[req.track].dimensions.map((d) => d.id);
  const out = await callJson({
    system: evaluationSystemPrompt(req),
    user: evaluationUserPrompt(req),
    schema: {
      type: "object",
      properties: {
        dimensions: {
          type: "array",
          description: `Exactly one entry for each of these dimension ids, in this order: ${ids.join(", ")}.`,
          items: {
            type: "object",
            properties: {
              id: { type: "string", enum: ids },
              score: { type: "integer", enum: [1, 2, 3, 4, 5] },
              note: { type: "string", description: "One sentence justifying the score, pointing at what was said." },
            },
            required: ["id", "score", "note"],
            additionalProperties: false,
          },
        },
        verdict: { type: "string" },
        strengths: { type: "array", items: { type: "string" } },
        gaps: { type: "array", items: { type: "string" } },
        sharper: { type: "string" },
        followup: { type: "string" },
      },
      required: ["dimensions", "verdict", "strengths", "gaps", "sharper", "followup"],
      additionalProperties: false,
    },
    maxTokens: 16000,
    effort: "medium",
  });
  return EvaluationOut.parse(out);
}
