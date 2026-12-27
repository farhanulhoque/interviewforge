"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CornerDownRight,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Target,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api } from "@/lib/client";
import { COMPANIES } from "@/lib/coach/companies";
import { TRACKS } from "@/lib/coach/rubrics";
import type { Modes, SessionWithTurns, Turn } from "@/lib/types";
import { Score } from "./Dial";
import { FeedbackView } from "./FeedbackView";
import { speak, stopSpeaking, useVoice } from "./useVoice";

const TTS_KEY = "interviewforge.readAloud";
const SHORT_ANSWER_WORDS = 60;
const GRADING_STEPS = ["Reading your answer", "Scoring it against the rubric", "Writing up what a strong answer sounds like", "Choosing the follow-up"];

function clock(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function wordCount(s: string) {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}

/**
 * The interview itself. The last turn in the session is the "current" one:
 * either waiting for an answer, or answered and showing feedback.
 * Earlier turns are listed above it, collapsed.
 */
export function InterviewRoom({ session, modes }: { session: SessionWithTurns; modes: Modes }) {
  const [turns, setTurns] = useState<Turn[]>(session.turns);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState<null | "grading" | "followup" | "new">(null);
  const [error, setError] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [gradeStep, setGradeStep] = useState(0);

  const answerRef = useRef(answer);
  answerRef.current = answer;
  const getAnswer = useCallback(() => answerRef.current, []);
  const voice = useVoice({ preferred: modes.stt, getAnswer, setAnswer });

  const track = TRACKS[session.track];
  const current = turns[turns.length - 1];
  const earlier = turns.slice(0, -1);
  const open = Boolean(current && !current.feedback);
  const words = wordCount(answer);

  // Remember the read-aloud preference on this device.
  useEffect(() => {
    try {
      setReadAloud(localStorage.getItem(TTS_KEY) === "1");
    } catch {
      /* storage unavailable: default off */
    }
  }, []);
  const toggleReadAloud = () => {
    const next = !readAloud;
    setReadAloud(next);
    try {
      localStorage.setItem(TTS_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (next && current && !current.feedback) speak(current.question);
    else stopSpeaking();
  };

  // Speak each new question when read-aloud is on.
  const spoken = useRef<string | null>(null);
  useEffect(() => {
    if (readAloud && current && !current.feedback && spoken.current !== current.id) {
      spoken.current = current.id;
      speak(current.question);
    }
  }, [readAloud, current]);
  useEffect(() => () => stopSpeaking(), []);

  // Time spent on the open question (since it appeared on this screen).
  useEffect(() => {
    setElapsed(0);
    if (!open) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [current?.id, open]);

  // Cycle the "what the coach is doing" steps while grading.
  useEffect(() => {
    if (busy !== "grading") return;
    setGradeStep(0);
    const t = setInterval(() => setGradeStep((s) => Math.min(s + 1, GRADING_STEPS.length - 1)), 2600);
    return () => clearInterval(t);
  }, [busy]);

  // Warn before leaving with an unsent answer.
  useEffect(() => {
    if (!open || !answer.trim()) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [open, answer]);

  const toggleMic = () => {
    if (voice.status === "recording") voice.stop();
    else {
      stopSpeaking();
      voice.start();
    }
  };

  const canSubmit = open && busy === null && Boolean(answer.trim()) && voice.status === "idle";

  const submit = async () => {
    if (!current || !canSubmit) return;
    voice.stop();
    stopSpeaking();
    setBusy("grading");
    setError(null);
    try {
      const graded = await api<Turn>(`/api/turns/${current.id}/answer`, {
        method: "POST",
        json: { answer, input_mode: voice.used ? "voice" : "typed" },
      });
      setTurns((prev) => prev.map((t) => (t.id === graded.id ? graded : t)));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      // The answer stays in the box so nothing is lost.
      setError(e instanceof Error ? e.message : "Could not evaluate that answer.");
    } finally {
      setBusy(null);
    }
  };

  const ask = async (followupOf: string | null) => {
    setBusy(followupOf ? "followup" : "new");
    setError(null);
    try {
      const turn = await api<Turn>(`/api/sessions/${session.id}/question`, {
        method: "POST",
        json: { followup_of: followupOf },
      });
      setTurns((prev) => (prev.some((t) => t.id === turn.id) ? prev : [...prev, turn]));
      setAnswer("");
      voice.reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get the next question.");
    } finally {
      setBusy(null);
    }
  };

  if (!current) {
    return (
      <div className="empty">
        <h3 className="h3">This session has no questions.</h3>
        <Link href="/" className="btn">
          Start a new interview
        </Link>
      </div>
    );
  }

  const micBusy = voice.status === "transcribing";
  const recording = voice.status === "recording";
  const mainCount = turns.filter((t) => t.kind === "main").length;
  const qLabel = current.kind === "followup" ? "Follow-up" : `Question ${mainCount}`;

  return (
    <div>
      <div className="room-head">
        <div className="room-meta">
          <span className="tag accent">{track.label}</span>
          <span className="tag">{session.level}</span>
          <span className="tag">{COMPANIES[session.company].label}</span>
          <span className="tag hide-sm" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>
            {session.role}
          </span>
        </div>
        {turns.length > 1 && (
          <div className="thread" aria-label={`${turns.length} questions in this session`} title={`${turns.length} questions in this session`}>
            {turns.map((t, i) => (
              <span key={t.id} className={`thread-pip ${i === turns.length - 1 ? (t.feedback ? "done" : "now") : "done"}`} />
            ))}
          </div>
        )}
      </div>

      {earlier.length > 0 && (
        <div className="past">
          <div className="lbl" style={{ marginBottom: 2 }}>
            Earlier in this session
          </div>
          {earlier.map((t, i) => (
            <PastTurn key={t.id} turn={t} index={i + 1} />
          ))}
        </div>
      )}

      <section className="stage rise" key={current.id} aria-label="Interviewer's question">
        <div className="stage-top">
          <div className="who">
            <div className={`who-avatar${readAloud && open ? " speaking" : ""}`}>
              <Target size={17} />
            </div>
            <div>
              <div className="who-name">Interviewer</div>
              <div className="who-role">{qLabel}</div>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {open && readAloud && (
              <button type="button" className="stage-btn" onClick={() => speak(current.question)} title="Read the question again" aria-label="Read the question again">
                <RotateCcw size={16} />
              </button>
            )}
            <button
              type="button"
              className="stage-btn"
              onClick={toggleReadAloud}
              aria-pressed={readAloud}
              title={readAloud ? "Reading questions aloud (click to turn off)" : "Read questions aloud"}
              aria-label={readAloud ? "Turn off read-aloud" : "Read questions aloud"}
            >
              {readAloud ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>
        <h1 className="stage-q">{current.question}</h1>
        {open && (
          <div className="stage-foot">
            <span className="stage-chip">Aim for 2 to 4 minutes</span>
            {current.kind === "followup" && <span className="stage-chip">Builds on your last answer</span>}
          </div>
        )}
      </section>

      {open && busy !== "grading" && (
        <div className="rise rise-1">
          <div className={`composer${recording ? " recording" : ""}`}>
            <label htmlFor="answer" className="sr-only">
              Your answer
            </label>
            <textarea
              id="answer"
              className="textarea"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void submit();
                }
              }}
              placeholder={track.placeholder}
              rows={9}
            />
            <div className="composer-bar">
              {voice.engine !== "none" && (
                <button
                  type="button"
                  className={`mic${recording ? " rec" : ""}`}
                  onClick={toggleMic}
                  disabled={micBusy}
                  aria-label={recording ? "Stop recording" : "Answer by voice"}
                >
                  <span className="mic-orb">
                    {micBusy ? <Loader2 size={15} className="spin" /> : recording ? <Square size={12} fill="currentColor" /> : <Mic size={15} />}
                  </span>
                  {micBusy ? (
                    "Transcribing…"
                  ) : recording ? (
                    <>
                      <span className="bars" aria-hidden>
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      Stop · {clock(voice.seconds)}
                    </>
                  ) : answer.trim() ? (
                    "Keep talking"
                  ) : (
                    "Answer by voice"
                  )}
                </button>
              )}
              <div className="composer-stats" aria-live="off">
                <span>
                  {words} word{words === 1 ? "" : "s"}
                </span>
                <span className="est">≈ {clock(Math.round((words / 140) * 60))} spoken</span>
                <span title="Time on this question">{clock(elapsed)} elapsed</span>
                {words > 0 && words < SHORT_ANSWER_WORDS && <span className="warn">Short answers score low</span>}
              </div>
            </div>
          </div>

          {recording && (
            <p className="voice-line rec" role="status">
              <span className="dot" style={{ animation: "pulse 1.2s ease-in-out infinite" }} /> Listening.{" "}
              {voice.engine === "server" ? "Press stop when you're done and your answer will be transcribed." : "Your words appear as you speak."}
            </p>
          )}
          {micBusy && (
            <p className="voice-line" role="status">
              <Loader2 size={14} className="spin" /> Turning your recording into text…
            </p>
          )}
          {voice.error && (
            <div className="err" role="alert">
              {voice.error}
            </div>
          )}

          <div className="submit-row">
            <button className="btn lg" onClick={submit} disabled={!canSubmit}>
              Get feedback <ArrowRight size={17} />
            </button>
            <span className="small muted kbd-hint">
              or press <span className="kbd">Ctrl</span> + <span className="kbd">Enter</span>
            </span>
          </div>
          {error && (
            <div className="err" role="alert">
              {error}
            </div>
          )}

          <details className="tips">
            <summary>
              <ChevronRight size={15} /> What the coach is listening for
            </summary>
            <div className="tips-body">
              {track.dimensions.map((d) => (
                <div key={d.id} className="tip">
                  <strong>{d.label}</strong>
                  <span>{d.measures}</span>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {busy === "grading" && (
        <section className="card grading rise" aria-live="polite">
          <div className="between">
            <h2 className="h3">Your interviewer is writing up feedback</h2>
            <Loader2 size={18} className="spin" style={{ color: "var(--accent)" }} />
          </div>
          <ol className="grading-steps">
            {GRADING_STEPS.map((s, i) => (
              <li key={s} className={`gstep ${i < gradeStep ? "done" : i === gradeStep ? "on" : ""}`}>
                <span className="gstep-icon">{i < gradeStep ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <div className="quote" style={{ maxHeight: 120, overflow: "hidden" }}>
            {answer}
          </div>
        </section>
      )}

      {current.feedback && (
        <div>
          <details className="turn" style={{ marginTop: 18 }}>
            <summary>
              <ChevronRight size={15} className="chev" />
              <span className="turn-q">Your answer</span>
              {current.input_mode === "voice" && <span className="tag">Voice</span>}
            </summary>
            <div className="turn-body">
              <div className="quote">{current.answer}</div>
            </div>
          </details>

          <FeedbackView feedback={current.feedback} />

          <section className="next-card rise rise-4" style={{ marginTop: 14 }} aria-label="What next">
            <div>
              <span className="lbl">The interviewer would ask next</span>
              <p className="next-q" style={{ marginTop: 8 }}>
                “{current.feedback.followup}”
              </p>
            </div>
            <div className="next-actions">
              <button className="btn" onClick={() => ask(current.id)} disabled={busy !== null}>
                {busy === "followup" ? <Loader2 size={17} className="spin" /> : <CornerDownRight size={17} />} Answer the follow-up
              </button>
              <button className="btn ghost" onClick={() => ask(null)} disabled={busy !== null}>
                {busy === "new" && <Loader2 size={16} className="spin" />} New question
              </button>
            </div>
            <Link href="/history" className="small" style={{ color: "var(--stage-muted)" }}>
              Finish for now, it's all saved
            </Link>
          </section>
          {error && (
            <div className="err" role="alert">
              {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PastTurn({ turn, index }: { turn: Turn; index: number }) {
  return (
    <details className="turn">
      <summary>
        <ChevronRight size={15} className="chev" />
        <span className="meta">{turn.kind === "followup" ? "↳" : `Q${index}`}</span>
        <span className="turn-q">{turn.question}</span>
        {turn.overall != null && <Score value={turn.overall} />}
      </summary>
      <div className="turn-body">
        {turn.answer && (
          <>
            <span className="lbl">Your answer</span>
            <div className="quote">{turn.answer}</div>
          </>
        )}
        {turn.feedback ? <FeedbackView feedback={turn.feedback} /> : <p className="muted small">Not answered.</p>}
      </div>
    </details>
  );
}
