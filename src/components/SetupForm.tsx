"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Check, Code2, Info, Loader2, Lock, MessagesSquare, Network, Sparkles } from "lucide-react";
import { api } from "@/lib/client";
import { COMPANIES, COMPANY_LIST } from "@/lib/coach/companies";
import { LEVEL_BAR, TRACKS, TRACK_LIST } from "@/lib/coach/rubrics";
import type { CompanyId, Entitlements, Level, SessionWithTurns, TrackId } from "@/lib/types";
import { LEVELS } from "@/lib/types";

const TRACK_ICON: Record<TrackId, typeof MessagesSquare> = {
  behavioral: MessagesSquare,
  coding: Code2,
  system: Network,
};

const ROLE_SUGGESTIONS = [
  "Software Engineer",
  "Frontend Engineer",
  "Backend Engineer",
  "Full-stack Engineer",
  "Machine Learning Engineer",
  "Engineering Manager",
];

/** The level bar, shortened to its first sentence, for a hint under the picker. */
function levelHint(level: Level) {
  const text = LEVEL_BAR[level];
  const afterColon = text.slice(text.indexOf(":") + 1).trim();
  const first = afterColon.split(". ")[0].replace(/\.$/, "");
  return first.charAt(0).toUpperCase() + first.slice(1) + ".";
}

/** Pick a track, level, company and role, then start a session. */
export function SetupForm({ ent }: { ent: Entitlements }) {
  const router = useRouter();
  const [track, setTrack] = useState<TrackId>("behavioral");
  const [level, setLevel] = useState<Level>("Senior");
  const [company, setCompany] = useState<CompanyId>("google");
  const [role, setRole] = useState("Software Engineer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canStart = ent.can_start_session && role.trim().length >= 2 && ent.tracks.includes(track);

  const start = async () => {
    if (!canStart) return;
    setLoading(true);
    setError(null);
    try {
      const session = await api<SessionWithTurns>("/api/sessions", {
        method: "POST",
        json: { track, level, company, role: role.trim() },
      });
      router.push(`/session/${session.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the interview.");
      setLoading(false);
    }
  };

  const t = TRACKS[track];

  return (
    <div className="setup">
      <div>
        <section className="card step rise rise-1" aria-labelledby="step-track">
          <div className="step-head">
            <span className="step-num">1</span>
            <h2 className="h3" id="step-track">
              What kind of interview?
            </h2>
          </div>
          <div className="choices">
            {TRACK_LIST.map((tr) => {
              const locked = !ent.tracks.includes(tr.id);
              const on = track === tr.id;
              const Icon = TRACK_ICON[tr.id];
              return (
                <button
                  key={tr.id}
                  type="button"
                  className="choice"
                  disabled={locked}
                  aria-pressed={on}
                  onClick={() => setTrack(tr.id)}
                >
                  <span className="choice-icon">
                    <Icon size={18} />
                  </span>
                  <span className="choice-title">{tr.label}</span>
                  {locked && (
                    <span className="tag accent choice-lock">
                      <Lock size={10} /> Pro
                    </span>
                  )}
                  <span className="choice-blurb">{tr.blurb}</span>
                  {on && <Check size={17} className="choice-check" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="card step rise rise-2" aria-labelledby="step-level">
          <div className="step-head">
            <span className="step-num">2</span>
            <h2 className="h3" id="step-level">
              Your target level
            </h2>
          </div>
          <div className="seg" role="group" aria-label="Level">
            {LEVELS.map((l) => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>
                {l}
              </button>
            ))}
          </div>
          <p className="level-note">
            <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            {levelHint(level)}
          </p>
        </section>

        <section className="card step rise rise-3" aria-labelledby="step-company">
          <div className="step-head">
            <span className="step-num">3</span>
            <h2 className="h3" id="step-company">
              Whose bar?
            </h2>
          </div>
          <div className="choices two">
            {COMPANY_LIST.map((c) => (
              <button key={c.id} type="button" className="choice" aria-pressed={company === c.id} onClick={() => setCompany(c.id)}>
                <span className="choice-icon">
                  <Building2 size={18} />
                </span>
                <span className="choice-title">{c.label}</span>
                <span className="choice-blurb">{c.blurb}</span>
                {company === c.id && <Check size={17} className="choice-check" />}
              </button>
            ))}
          </div>
        </section>

        <section className="card step rise rise-4" aria-labelledby="step-role">
          <div className="step-head">
            <span className="step-num">4</span>
            <h2 className="h3" id="step-role">
              The role
            </h2>
          </div>
          <label className="sr-only" htmlFor="role">
            Target role
          </label>
          <input
            id="role"
            className="input"
            value={role}
            maxLength={120}
            placeholder="e.g. Backend Engineer, Payments"
            onChange={(e) => setRole(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && start()}
          />
          <div className="chips">
            {ROLE_SUGGESTIONS.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={role === r} onClick={() => setRole(r)}>
                {r}
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="card brief rise rise-2" aria-label="Interview summary">
        <div className="brief-top">
          <span className="lbl">Your interview</span>
          <div className="brief-title">
            {level} {t.label.replace(" (approach)", "")} interview
          </div>
        </div>
        <div className="brief-body">
          <ul className="brief-list">
            <li>
              <span>Role</span>
              <span>{role.trim() || "–"}</span>
            </li>
            <li>
              <span>Calibration</span>
              <span>{COMPANIES[company].label}</span>
            </li>
            <li>
              <span>Answer</span>
              <span>Voice or typed</span>
            </li>
          </ul>
          <div>
            <div className="lbl" style={{ marginBottom: 8 }}>
              Scored on
            </div>
            <div className="dims-mini">
              {t.dimensions.map((d) => (
                <span key={d.id} className="tag" title={d.measures}>
                  {d.label}
                </span>
              ))}
            </div>
          </div>

          {ent.session_limit !== null && (
            <div className="quota">
              <div className="between">
                <span>Free sessions</span>
                <span>
                  {Math.min(ent.sessions_used, ent.session_limit)} of {ent.session_limit} used
                </span>
              </div>
              <div className="quota-bar">
                <i style={{ width: `${Math.min(100, (ent.sessions_used / ent.session_limit) * 100)}%` }} />
              </div>
            </div>
          )}

          {ent.can_start_session ? (
            <button className="btn lg block brief-start" onClick={start} disabled={loading || !canStart}>
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" /> Preparing your question…
                </>
              ) : (
                <>
                  <Sparkles size={18} /> Start interview <ArrowRight size={17} />
                </>
              )}
            </button>
          ) : (
            <Link className="btn lg block brief-start" href="/account">
              <Lock size={17} /> Upgrade to keep practising
            </Link>
          )}
          {!ent.can_start_session && (
            <p className="small muted">You&apos;ve used all {ent.session_limit} free sessions.</p>
          )}
          {error && (
            <div className="err" role="alert">
              {error}
            </div>
          )}
        </div>
      </aside>

      <div className="mobile-cta" role="region" aria-label="Start interview">
        <div className="mobile-cta-text">
          <strong>
            {level} {t.label.replace(" (approach)", "")}
          </strong>
          {COMPANIES[company].label} · {role.trim() || "Pick a role"}
        </div>
        {ent.can_start_session ? (
          <button className="btn" onClick={start} disabled={loading || !canStart}>
            {loading ? <Loader2 size={17} className="spin" /> : <Sparkles size={17} />} Start
          </button>
        ) : (
          <Link className="btn" href="/account">
            <Lock size={16} /> Upgrade
          </Link>
        )}
      </div>
    </div>
  );
}
