import { ApiError, route } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { sttEnabled, sttModel } from "@/lib/config";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;

const MAX_BYTES = 24 * 1024 * 1024; // the transcription API rejects files over 25 MB

/**
 * POST /api/transcribe — multipart form with an "audio" file; returns { text }.
 * Forwards the recording to OpenAI's speech-to-text API. The key stays on the server.
 */
export const POST = route(async (req) => {
  const user = await requireUserApi();
  if (!sttEnabled()) {
    throw new ApiError(501, "stt_not_configured", "Server transcription is not configured (OPENAI_API_KEY is not set).");
  }
  rateLimit(user.id, "stt");

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    throw new ApiError(400, "bad_request", "No audio was received.");
  }
  if (audio.size > MAX_BYTES) {
    throw new ApiError(413, "too_large", "That recording is too long. Keep answers under about 10 minutes.");
  }

  const ext = audio.type.includes("mp4") ? "mp4" : audio.type.includes("ogg") ? "ogg" : "webm";
  const out = new FormData();
  out.append("file", audio, `answer.${ext}`);
  out.append("model", sttModel());
  out.append("language", "en");
  // A short prompt nudges the model towards the right spelling of technical terms.
  out.append("prompt", "A software engineering interview answer. Terms: API, latency, QPS, Kubernetes, hash map, O(n log n).");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: out,
  });
  if (!res.ok) {
    console.error("[transcribe] OpenAI error:", res.status, await res.text().catch(() => ""));
    throw new ApiError(502, "stt_failed", "Transcription failed. Please try again, or type your answer.");
  }
  const json = (await res.json()) as { text?: string };
  return { text: (json.text ?? "").trim() };
});
