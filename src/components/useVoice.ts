"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

/**
 * Voice input for the answer box, with two engines behind one interface:
 *
 *  - "server":  records audio with MediaRecorder and sends it to /api/transcribe
 *               when you stop. Reliable in every modern browser. Needs OPENAI_API_KEY.
 *  - "browser": the browser's built-in SpeechRecognition (live text as you speak).
 *               Free, but only dependable in Chrome and Edge. Used as the fallback.
 *
 * Both append to whatever is already in the answer box; neither overwrites it.
 */

type Status = "idle" | "recording" | "transcribing";

// Minimal typings for the non-standard SpeechRecognition API.
interface SRResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface SREvent {
  resultIndex: number;
  results: { length: number; [i: number]: SRResult };
}
interface SRInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SREvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
}

function getSR(): (new () => SRInstance) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SRInstance; webkitSpeechRecognition?: new () => SRInstance };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const join = (a: string, b: string) => {
  const left = a.trimEnd();
  const right = b.trim();
  return left && right ? `${left} ${right}` : left || right;
};

export function useVoice(opts: {
  preferred: "server" | "browser";
  getAnswer: () => string;
  setAnswer: (text: string) => void;
}) {
  const { preferred, getAnswer, setAnswer } = opts;
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [engine, setEngine] = useState<"server" | "browser" | "none">("none");
  const [used, setUsed] = useState(false);

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const sr = useRef<SRInstance | null>(null);
  const wantListening = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Decide which engine this browser can use (after mount, to avoid SSR mismatch).
  useEffect(() => {
    const canRecord = typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
    if (preferred === "server" && canRecord) setEngine("server");
    else if (getSR()) setEngine("browser");
    else setEngine("none");
  }, [preferred]);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const startTimer = () => {
    setSeconds(0);
    stopTimer();
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const startServer = useCallback(async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow it in the browser's site settings, or type your answer.");
      return;
    }
    // Chrome and Firefox record webm; Safari records mp4.
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      stopTimer();
      const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
      if (!blob.size) {
        setStatus("idle");
        return;
      }
      setStatus("transcribing");
      try {
        const form = new FormData();
        form.append("audio", blob);
        const { text } = await api<{ text: string }>("/api/transcribe", { method: "POST", body: form });
        if (text) {
          setAnswer(join(getAnswer(), text));
          setUsed(true);
        } else {
          setError("No speech was detected in that recording.");
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Transcription failed.");
      } finally {
        setStatus("idle");
      }
    };
    recorder.current = rec;
    rec.start();
    startTimer();
    setStatus("recording");
  }, [getAnswer, setAnswer]);

  const startBrowser = useCallback(() => {
    const SR = getSR();
    if (!SR) return;
    // A new recognizer per recording, so nothing leaks from the previous answer.
    let base = getAnswer();
    let finalText = "";
    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText = join(finalText, t);
        else interim += t;
      }
      setAnswer(join(base, join(finalText, interim)));
      setUsed(true);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantListening.current = false;
        setError("Microphone access was blocked. Allow it in the browser's site settings, or type your answer.");
      }
    };
    r.onend = () => {
      // Chrome ends recognition after a pause. Keep going until the user stops it.
      if (wantListening.current) {
        base = join(base, finalText);
        finalText = "";
        try {
          r.start();
          return;
        } catch {
          /* fall through and stop */
        }
      }
      wantListening.current = false;
      stopTimer();
      setStatus("idle");
    };
    sr.current = r;
    wantListening.current = true;
    try {
      r.start();
      startTimer();
      setStatus("recording");
    } catch {
      wantListening.current = false;
    }
  }, [getAnswer, setAnswer]);

  const start = useCallback(() => {
    setError(null);
    if (engine === "server") void startServer();
    else if (engine === "browser") startBrowser();
    else setError("Voice input isn't supported in this browser. Type your answer instead.");
  }, [engine, startServer, startBrowser]);

  const stop = useCallback(() => {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    if (sr.current) {
      wantListening.current = false;
      sr.current.stop();
    }
  }, []);

  /** Call when moving to a new question. */
  const reset = useCallback(() => {
    stop();
    setUsed(false);
    setError(null);
  }, [stop]);

  useEffect(() => () => {
    wantListening.current = false;
    stopTimer();
    try {
      sr.current?.stop();
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    } catch {
      /* ignore */
    }
  }, []);

  return { status, error, seconds, engine, used, start, stop, reset };
}

/** Reads text aloud with the browser's built-in voices. */
export function speak(text: string) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 1;
    window.speechSynthesis.speak(u);
  } catch {
    /* speech is a nicety; never break the page over it */
  }
}

export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}
