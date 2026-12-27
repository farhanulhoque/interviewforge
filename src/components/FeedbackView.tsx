import { Lightbulb, Minus, Plus, Scale } from "lucide-react";
import { BAND_LABEL, bandOf, dimBand } from "@/lib/site";
import type { Feedback } from "@/lib/types";
import { Dial } from "./Dial";

function Points({ items, kind }: { items: string[]; kind: "plus" | "minus" }) {
  if (!items?.length) {
    return <p className="small muted">{kind === "plus" ? "Nothing stood out yet. That's what the follow-up is for." : "No major gaps."}</p>;
  }
  return (
    <ul className="points">
      {items.map((it, i) => (
        <li key={i} className="point">
          <span className={`point-mark ${kind}`} aria-hidden>
            {kind === "plus" ? <Plus size={13} strokeWidth={3} /> : <Minus size={13} strokeWidth={3} />}
          </span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

/** The full write-up for one answered question. */
export function FeedbackView({ feedback }: { feedback: Feedback }) {
  const band = bandOf(feedback.overall);
  return (
    <div className="fb">
      <section className="card fb-hero rise" aria-label="Overall score">
        <Dial score={feedback.overall} />
        <div>
          <span className="band" data-band={band}>
            <span className="dot" /> {BAND_LABEL[band]}
          </span>
          <p className={`verdict${feedback.verdict.length > 140 ? " long" : ""}`}>{feedback.verdict}</p>
        </div>
      </section>

      <section className="rise rise-1" aria-labelledby="fb-rubric">
        <h3 className="sr-only" id="fb-rubric">
          Rubric scores
        </h3>
        <div className="dims">
          {feedback.dimensions.map((d) => {
            const b = dimBand(d.score);
            return (
              <div key={d.id} className="dim">
                <div className="dim-head">
                  <span className="dim-name">{d.label}</span>
                  <span className="dim-score">
                    {d.score}
                    <small>/5</small>
                  </span>
                </div>
                <div className="pips" data-band={b} aria-hidden>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} className={n <= d.score ? "on" : ""} />
                  ))}
                </div>
                {d.note && <p className="dim-note">{d.note}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid2 rise rise-2">
        <section className="card">
          <div className="card-title">
            <Scale size={17} style={{ color: "var(--good)" }} />
            <h3 className="h3">What worked</h3>
          </div>
          <Points items={feedback.strengths} kind="plus" />
        </section>
        <section className="card">
          <div className="card-title">
            <Scale size={17} style={{ color: "var(--bad)" }} />
            <h3 className="h3">What was missing</h3>
          </div>
          <Points items={feedback.gaps} kind="minus" />
        </section>
      </div>

      <section className="sharper rise rise-3">
        <span className="eyebrow">
          <Lightbulb size={14} /> How a strong candidate answers
        </span>
        <p>{feedback.sharper}</p>
      </section>
    </div>
  );
}
