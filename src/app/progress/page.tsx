import Link from "next/link";
import { BarChart3, Flame, Lock, Target, TrendingDown, TrendingUp } from "lucide-react";
import { RetryButton } from "@/components/actions";
import { Score } from "@/components/Dial";
import { TrendChart } from "@/components/TrendChart";
import { requireUserPage } from "@/lib/auth";
import { getEntitlements } from "@/lib/billing";
import { computeProgress, RECENT_WINDOW, RESURFACE_BELOW, type DimensionStat } from "@/lib/progress";
import { getStore } from "@/lib/store";

export const metadata = { title: "Progress" };

function Delta({ value, unit }: { value: number | null; unit: string }) {
  if (value === null) return <>Not enough history yet</>;
  if (value === 0) return <>No change {unit}</>;
  return value > 0 ? (
    <span className="up">
      <TrendingUp size={14} style={{ display: "inline", verticalAlign: -2 }} /> +{value} {unit}
    </span>
  ) : (
    <span className="down">
      <TrendingDown size={14} style={{ display: "inline", verticalAlign: -2 }} /> {value} {unit}
    </span>
  );
}

function DimensionRow({ d }: { d: DimensionStat }) {
  return (
    <div className="bar-row">
      <div className="bar-head">
        <span>{d.label}</span>
        <span className="bar-val">
          {d.recent_avg} / 5
          {d.delta !== null && d.delta !== 0 && (
            <span className={d.delta > 0 ? "up" : "down"}>
              {" "}
              {d.delta > 0 ? "▲" : "▼"} {Math.abs(d.delta)}
            </span>
          )}
        </span>
      </div>
      <div className="bar" title={`${d.label}: ${d.recent_avg} out of 5 over your last ${Math.min(d.samples, RECENT_WINDOW)} answers`}>
        <i style={{ width: `${(d.recent_avg / 5) * 100}%` }} />
      </div>
    </div>
  );
}

/** Progress: are scores improving, where are the weak spots, and what to redo. */
export default async function ProgressPage() {
  const user = await requireUserPage();
  const store = await getStore();
  const [profile, sessions, turns] = await Promise.all([
    store.getProfile(user),
    store.listSessions(user.id),
    store.listAllTurns(user.id),
  ]);
  const ent = getEntitlements(profile, sessions.length);

  if (!ent.progress) {
    return (
      <div className="page narrow">
        <header className="ph rise">
          <div>
            <h1 className="display">Progress</h1>
          </div>
        </header>
        <div className="empty rise rise-1">
          <span className="empty-icon">
            <Lock size={22} />
          </span>
          <h3 className="h3">See whether you're actually getting better</h3>
          <p>
            Your score trend, the rubric areas holding you back, and a list of questions to redo. New questions are
            steered towards your weak spots. Progress tracking is part of Pro.
          </p>
          <Link className="btn" href="/account">
            See Pro
          </Link>
        </div>
      </div>
    );
  }

  const p = computeProgress(sessions, turns);

  if (p.answered === 0) {
    return (
      <div className="page narrow">
        <header className="ph rise">
          <div>
            <h1 className="display">Progress</h1>
          </div>
        </header>
        <div className="empty rise rise-1">
          <span className="empty-icon">
            <BarChart3 size={22} />
          </span>
          <h3 className="h3">Nothing to chart yet</h3>
          <p>Answer your first question and your scores, strengths and weak spots will start to show up here.</p>
          <Link href="/" className="btn">
            Start an interview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="ph rise">
        <div>
          <span className="eyebrow plain">Same rubric every time, so weeks compare fairly</span>
          <h1 className="display">Progress</h1>
        </div>
      </header>

      <div className="tiles rise rise-1">
        <div className="tile">
          <span className="lbl">Recent average</span>
          <span className="tile-value">
            {p.recent_avg}
            <small>/ 10</small>
          </span>
          <span className="tile-note">
            <Delta value={p.delta} unit={`vs the ${RECENT_WINDOW} before`} />
          </span>
        </div>
        <div className="tile">
          <span className="lbl">All-time average</span>
          <span className="tile-value">
            {p.avg_overall}
            <small>/ 10</small>
          </span>
          <span className="tile-note">across every answer</span>
        </div>
        <div className="tile">
          <span className="lbl">Answers</span>
          <span className="tile-value">{p.answered}</span>
          <span className="tile-note">
            in {p.sessions} session{p.sessions === 1 ? "" : "s"}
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
      </div>

      <div className="section-head">
        <h2 className="h2">Score per answer</h2>
        <p>Dashed lines mark the 4, 6 and 8 bands.</p>
      </div>
      <div className="card rise rise-2">
        <TrendChart points={p.trend} />
      </div>

      {p.focus.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="h2">Where to focus</h2>
            <p>Your lowest rubric areas lately. New questions give you room to practise these.</p>
          </div>
          <div className="grid3">
            {p.focus.map((f) => (
              <div key={`${f.track}-${f.id}`} className="card focus-card">
                <div className="between" style={{ marginBottom: 8 }}>
                  <span className="lbl">{f.track_label}</span>
                  <Score value={f.recent_avg} of={5} />
                </div>
                <div className="h3" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Target size={16} style={{ color: "var(--accent)" }} /> {f.label}
                </div>
                <p className="small muted" style={{ marginTop: 6 }}>
                  {f.measures}
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="section-head">
        <h2 className="h2">By track</h2>
        <p>Bars show your last {RECENT_WINDOW} answers; arrows compare them with earlier ones.</p>
      </div>
      <div className="grid2">
        {p.tracks.map((t) => (
          <div key={t.track} className="card">
            <div className="between" style={{ marginBottom: 16 }}>
              <div>
                <div className="h3">{t.label}</div>
                <div className="small muted">
                  {t.answered} answer{t.answered === 1 ? "" : "s"}
                </div>
              </div>
              <Score value={t.avg} title="Average overall score on this track" />
            </div>
            <div className="stack" style={{ gap: 14 }}>
              {t.dimensions.map((d) => (
                <DimensionRow key={d.id} d={d} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {p.resurface.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="h2">Questions to redo</h2>
            <p>Your best score is still under {RESURFACE_BELOW}. They leave this list once you beat it.</p>
          </div>
          <div className="slist">
            {p.resurface.map((r) => (
              <div key={r.turn_id} className="srow">
                <Link href={`/session/${r.session_id}`} className="srow-main">
                  <span className="srow-title" style={{ whiteSpace: "normal" }}>
                    {r.question}
                  </span>
                </Link>
                <div className="srow-actions">
                  <Score value={r.overall} />
                  <RetryButton turnId={r.turn_id} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
