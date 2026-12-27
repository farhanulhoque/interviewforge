import type { DimensionScore, Feedback, TrackId } from "../types";
import { TRACKS } from "./rubrics";

/** What the coach (real or demo) must return for an evaluation. */
export interface RawEvaluation {
  dimensions: { id: string; score: number; note: string }[];
  verdict: string;
  strengths: string[];
  gaps: string[];
  sharper: string;
  followup: string;
}

/**
 * Turns the coach's raw output into stored Feedback.
 *
 * The overall score is computed here, not by the model: the average of the
 * four 1-5 dimension scores mapped onto 0-10 (all 1s = 0, all 3s = 5,
 * all 5s = 10). Missing or out-of-range dimension scores are repaired so one
 * odd model response can never corrupt the history.
 */
export function buildFeedback(track: TrackId, raw: RawEvaluation): Feedback {
  const dims: DimensionScore[] = TRACKS[track].dimensions.map((d) => {
    const found = raw.dimensions.find((x) => x.id === d.id);
    const score = clamp(Math.round(Number(found?.score ?? 1)), 1, 5);
    return { id: d.id, label: d.label, score, note: (found?.note ?? "").trim() };
  });
  return {
    overall: overallFromDimensions(dims),
    verdict: raw.verdict.trim(),
    strengths: clean(raw.strengths),
    gaps: clean(raw.gaps),
    sharper: raw.sharper.trim(),
    followup: raw.followup.trim(),
    dimensions: dims,
  };
}

export function overallFromDimensions(dims: { score: number }[]): number {
  if (!dims.length) return 0;
  const avg = dims.reduce((s, d) => s + d.score, 0) / dims.length;
  return Math.round(((avg - 1) / 4) * 100) / 10;
}

function clean(items: string[]): string[] {
  return (items ?? []).map((s) => String(s).trim()).filter(Boolean).slice(0, 6);
}

function clamp(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
