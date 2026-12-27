import { bandOf } from "@/lib/site";

const COLOR = { strong: "var(--good)", solid: "var(--good)", borderline: "var(--warn)", low: "var(--bad)" } as const;

/** Circular 0-10 score. The colour always comes with the number, never alone. */
export function Dial({ score, className = "", small = false }: { score: number; className?: string; small?: boolean }) {
  const pct = Math.max(0, Math.min(10, score)) / 10;
  const R = 54;
  const C = 2 * Math.PI * R;
  const band = bandOf(score);
  return (
    <div className={`dial ${small ? "mini-dial" : ""} ${className}`} role="img" aria-label={`Score ${score} out of 10`}>
      <svg viewBox="0 0 128 128">
        <circle className="dial-track" cx="64" cy="64" r={R} fill="none" strokeWidth="11" />
        <circle
          className="dial-fill"
          cx="64"
          cy="64"
          r={R}
          fill="none"
          style={{ stroke: COLOR[band] }}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct)}
        />
      </svg>
      <div className="dial-label">
        <div>
          <div className="dial-num">{score}</div>
          {!small && <div className="dial-of">out of 10</div>}
        </div>
      </div>
    </div>
  );
}

/** Compact score badge, coloured by band. */
export function Score({ value, of = 10, title }: { value: number; of?: number; title?: string }) {
  const band = of === 10 ? bandOf(value) : bandOf(((value - 1) / 4) * 10);
  return (
    <span className="score" data-band={band} title={title}>
      {value}
      <small>/{of}</small>
    </span>
  );
}
