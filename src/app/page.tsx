import Link from "next/link";
import { ArrowRight, Flame, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Landing } from "@/components/Landing";
import { ModeNotice } from "@/components/ModeNotice";
import { SessionList } from "@/components/SessionList";
import { SetupForm } from "@/components/SetupForm";
import { WelcomeStrip } from "@/components/WelcomeStrip";
import { getUser } from "@/lib/auth";
import { getEntitlements } from "@/lib/billing";
import { freeSessionLimit, getModes } from "@/lib/config";
import { computeProgress, summarizeSessions } from "@/lib/progress";
import { getStore } from "@/lib/store";

/** Signed out: the landing page. Signed in: start an interview, and pick up recent ones. */
export default async function PracticePage() {
  const user = await getUser();
  if (!user) return <Landing freeLimit={freeSessionLimit()} />;

  const store = await getStore();
  const [profile, sessions, turns] = await Promise.all([
    store.getProfile(user),
    store.listSessions(user.id),
    store.listAllTurns(user.id),
  ]);
  const ent = getEntitlements(profile, sessions.length);
  const recent = summarizeSessions(sessions.slice(0, 4), turns);
  const p = computeProgress(sessions, turns);
  const name = user.email.includes("@localhost") ? "" : user.email.split("@")[0];

  return (
    <div className="page setup-page">
      <ModeNotice modes={getModes()} />
      <header className="ph rise">
        <div>
          <span className="eyebrow plain">
            {name ? `Welcome back, ${name}` : "Practice"}
          </span>
          <h1 className="display">
            Ready for your next <em>rep?</em>
          </h1>
          <p className="lede">Set up the interview you want to practise. Your first question is ready in seconds.</p>
        </div>
      </header>

      {p.answered > 0 && (
        <div className="tiles rise rise-1" style={{ marginBottom: 28 }}>
          <div className="tile">
            <span className="lbl">Recent average</span>
            <span className="tile-value">
              {p.recent_avg ?? "–"}
              <small>/ 10</small>
            </span>
            <span className="tile-note">
              {p.delta === null ? (
                "Last 5 answers"
              ) : p.delta >= 0 ? (
                <span className="up">
                  <TrendingUp size={14} style={{ display: "inline", verticalAlign: -2 }} /> +{p.delta} vs before
                </span>
              ) : (
                <span className="down">
                  <TrendingDown size={14} style={{ display: "inline", verticalAlign: -2 }} /> {p.delta} vs before
                </span>
              )}
            </span>
          </div>
          <div className="tile">
            <span className="lbl">Answers</span>
            <span className="tile-value">{p.answered}</span>
            <span className="tile-note">
              across {p.sessions} session{p.sessions === 1 ? "" : "s"}
            </span>
          </div>
          <div className="tile">
            <span className="lbl">Streak</span>
            <span className="tile-value">
              {p.streak_days}
              <small>day{p.streak_days === 1 ? "" : "s"}</small>
            </span>
            <span className="tile-note">
              <Flame size={14} /> {p.practice_days} day{p.practice_days === 1 ? "" : "s"} practised
            </span>
          </div>
          <div className="tile">
            <span className="lbl">Weakest area</span>
            <span className="tile-value" style={{ fontSize: 22, paddingTop: 6 }}>
              {p.focus[0]?.label ?? "–"}
            </span>
            <span className="tile-note">
              <Target size={14} /> {p.focus[0] ? `${p.focus[0].recent_avg}/5 · ${p.focus[0].track_label}` : "Needs a few more answers"}
            </span>
          </div>
        </div>
      )}

      {sessions.length === 0 && (
        <WelcomeStrip />
      )}

      <SetupForm ent={ent} />

      {recent.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="h2">Recent sessions</h2>
            <Link href="/history" className="link small">
              All history <ArrowRight size={14} style={{ display: "inline", verticalAlign: -2 }} />
            </Link>
          </div>
          <SessionList sessions={recent} />
        </>
      )}
    </div>
  );
}
