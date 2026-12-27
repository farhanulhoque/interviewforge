import { TRACKS } from "./coach/rubrics";
import type { SessionRow, TrackId, Turn } from "./types";
import { TRACK_IDS } from "./types";

/**
 * Progress analytics, computed from stored turns. Pure functions, no I/O,
 * so they are easy to test and identical for both storage backends.
 */

export interface TrendPoint {
  turn_id: string;
  session_id: string;
  at: string;
  overall: number;
  track: TrackId;
  question: string;
}

export interface DimensionStat {
  id: string;
  label: string;
  measures: string;
  /** Average 1-5 across all answers on this track. */
  avg: number;
  /** Average across the most recent RECENT_WINDOW answers. */
  recent_avg: number;
  /** recent_avg minus the average of the answers before that; null until there is enough history. */
  delta: number | null;
  samples: number;
}

export interface TrackStat {
  track: TrackId;
  label: string;
  answered: number;
  avg: number;
  dimensions: DimensionStat[];
}

export interface FocusArea extends DimensionStat {
  track: TrackId;
  track_label: string;
}

export interface ProgressData {
  answered: number;
  sessions: number;
  avg_overall: number | null;
  recent_avg: number | null;
  /** Change between the latest RECENT_WINDOW answers and the RECENT_WINDOW before them. */
  delta: number | null;
  practice_days: number;
  streak_days: number;
  trend: TrendPoint[];
  tracks: TrackStat[];
  focus: FocusArea[];
  resurface: TrendPoint[];
}

export const RECENT_WINDOW = 5;
/** Answers scoring below this are offered again on the progress page. */
export const RESURFACE_BELOW = 6;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

type Answered = Turn & { feedback: NonNullable<Turn["feedback"]>; answered_at: string };

function answeredTurns(turns: Turn[]): Answered[] {
  return (turns.filter((t) => t.feedback && t.answered_at) as Answered[]).sort((a, b) =>
    a.answered_at.localeCompare(b.answered_at)
  );
}

export function computeProgress(sessions: SessionRow[], turns: Turn[]): ProgressData {
  const trackOf = new Map(sessions.map((s) => [s.id, s.track]));
  const answered = answeredTurns(turns).filter((t) => trackOf.has(t.session_id));

  const trend: TrendPoint[] = answered.map((t) => ({
    turn_id: t.id,
    session_id: t.session_id,
    at: t.answered_at,
    overall: t.feedback.overall,
    track: trackOf.get(t.session_id)!,
    question: t.question,
  }));

  const overalls = trend.map((p) => p.overall);
  const recent = overalls.slice(-RECENT_WINDOW);
  const previous = overalls.slice(-2 * RECENT_WINDOW, -RECENT_WINDOW);

  const tracks: TrackStat[] = TRACK_IDS.map((track) => {
    const mine = answered.filter((t) => trackOf.get(t.session_id) === track);
    const dimensions: DimensionStat[] = TRACKS[track].dimensions.map((d) => {
      const scores = mine
        .map((t) => t.feedback.dimensions.find((x) => x.id === d.id)?.score)
        .filter((s): s is number => typeof s === "number");
      const rec = scores.slice(-RECENT_WINDOW);
      const prev = scores.slice(0, -RECENT_WINDOW);
      return {
        id: d.id,
        label: d.label,
        measures: d.measures,
        avg: round1(mean(scores)),
        recent_avg: round1(mean(rec)),
        delta: prev.length >= 2 ? round1(mean(rec) - mean(prev)) : null,
        samples: scores.length,
      };
    });
    return {
      track,
      label: TRACKS[track].label,
      answered: mine.length,
      avg: round1(mean(mine.map((t) => t.feedback.overall))),
      dimensions,
    };
  }).filter((t) => t.answered > 0);

  const focus: FocusArea[] = tracks
    .flatMap((t) =>
      t.dimensions.filter((d) => d.samples >= 2).map((d) => ({ ...d, track: t.track, track_label: t.label }))
    )
    .sort((a, b) => a.recent_avg - b.recent_avg)
    .slice(0, 3);

  // A weak answer stops being resurfaced once the same question has been
  // answered again with a passing score.
  const bestByQuestion = new Map<string, number>();
  for (const p of trend) bestByQuestion.set(p.question, Math.max(bestByQuestion.get(p.question) ?? 0, p.overall));
  const seen = new Set<string>();
  const resurface = [...trend]
    .reverse()
    .filter((p) => {
      if (seen.has(p.question)) return false;
      seen.add(p.question);
      return (bestByQuestion.get(p.question) ?? 0) < RESURFACE_BELOW;
    })
    .sort((a, b) => a.overall - b.overall)
    .slice(0, 5);

  const days = [...new Set(trend.map((p) => p.at.slice(0, 10)))].sort();

  return {
    answered: answered.length,
    sessions: new Set(answered.map((t) => t.session_id)).size,
    avg_overall: overalls.length ? round1(mean(overalls)) : null,
    recent_avg: recent.length ? round1(mean(recent)) : null,
    delta: previous.length >= 2 ? round1(mean(recent) - mean(previous)) : null,
    practice_days: days.length,
    streak_days: streak(days),
    trend,
    tracks,
    focus,
    resurface,
  };
}

/** Consecutive days practised, counting back from today or yesterday (UTC dates). */
function streak(days: string[]): number {
  if (!days.length) return 0;
  const set = new Set(days);
  const d = new Date();
  const key = () => d.toISOString().slice(0, 10);
  if (!set.has(key())) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (set.has(key())) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/**
 * The rubric dimensions a user is currently weakest on for a track. Fed to the
 * question generator so new questions give room to practise them.
 */
export function weakDimensions(sessions: SessionRow[], turns: Turn[], track: TrackId): string[] {
  const ids = new Set(sessions.filter((s) => s.track === track).map((s) => s.id));
  const mine = answeredTurns(turns)
    .filter((t) => ids.has(t.session_id))
    .slice(-12);
  if (mine.length < 3) return [];
  return TRACKS[track].dimensions
    .map((d) => ({
      id: d.id,
      avg: mean(
        mine.map((t) => t.feedback.dimensions.find((x) => x.id === d.id)?.score).filter((s): s is number => s != null)
      ),
    }))
    .filter((d) => d.avg > 0 && d.avg <= 3.5)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 2)
    .map((d) => d.id);
}

export interface SessionSummary extends SessionRow {
  answered: number;
  avg: number | null;
  first_question: string | null;
}

export function summarizeSessions(sessions: SessionRow[], turns: Turn[]): SessionSummary[] {
  return sessions.map((s) => {
    const mine = turns.filter((t) => t.session_id === s.id);
    const scores = mine.filter((t) => t.overall != null).map((t) => t.overall as number);
    return {
      ...s,
      answered: scores.length,
      avg: scores.length ? round1(mean(scores)) : null,
      first_question: mine[0]?.question ?? null,
    };
  });
}
