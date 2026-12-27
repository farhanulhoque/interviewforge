import { ApiError } from "./api";

/**
 * Per-user rate limits for the routes that cost money (AI calls and
 * transcription). Each bucket has a per-minute and a per-day window.
 *
 * State is kept in memory, on globalThis so it survives dev hot reloads.
 * That is exact for a single server process. On a serverless host each warm
 * instance keeps its own counts, so the effective limit is "per instance";
 * that still stops a runaway loop or a scripted abuser from one session, and
 * the provider-side spending limits (see docs/STATUS.md) are the hard ceiling.
 * To make limits global across instances, swap `hits` for a shared store
 * (for example a Postgres table or Upstash Redis) behind the same function.
 *
 * Limits can be tuned with environment variables (see .env.example).
 */

type Bucket = "ai" | "stt";

const DEFAULTS: Record<Bucket, { perMinute: number; perDay: number }> = {
  ai: { perMinute: 8, perDay: 150 },
  stt: { perMinute: 12, perDay: 300 },
};

function limits(bucket: Bucket) {
  const env = (name: string, fallback: number) => {
    const n = Number(process.env[name]);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
  };
  const prefix = bucket === "ai" ? "RATE_LIMIT_AI" : "RATE_LIMIT_STT";
  return {
    perMinute: env(`${prefix}_PER_MINUTE`, DEFAULTS[bucket].perMinute),
    perDay: env(`${prefix}_PER_DAY`, DEFAULTS[bucket].perDay),
  };
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const g = globalThis as unknown as { __ifRateHits?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__ifRateHits ??= new Map());

/** Records one call for this user, or throws a 429 if they are over a limit. */
export function rateLimit(userId: string, bucket: Bucket): void {
  const { perMinute, perDay } = limits(bucket);
  const key = `${bucket}:${userId}`;
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < DAY);

  const lastMinute = list.filter((t) => now - t < MINUTE).length;
  if (lastMinute >= perMinute) {
    hits.set(key, list);
    throw new ApiError(429, "rate_limited", "You're going a little fast. Wait a minute, then try again.");
  }
  if (list.length >= perDay) {
    hits.set(key, list);
    throw new ApiError(
      429,
      "rate_limited",
      bucket === "ai"
        ? "You've hit today's practice limit. It resets within 24 hours."
        : "You've hit today's transcription limit. You can still type your answers."
    );
  }
  list.push(now);
  hits.set(key, list);

  // Keep memory bounded: occasionally drop users with no recent calls.
  if (hits.size > 5000 && Math.random() < 0.01) {
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > DAY) hits.delete(k);
  }
}
