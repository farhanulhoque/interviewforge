"use client";

import { useState } from "react";
import { TRACKS } from "@/lib/coach/rubrics";
import type { TrendPoint } from "@/lib/progress";

/**
 * Overall score for each answer, in order. One series on a fixed 0-10 axis,
 * a soft area fill, a hover tooltip, and a table of the same data underneath.
 */
const W = 720;
const H = 240;
const PAD = { l: 32, r: 40, t: 14, b: 28 };

export function TrendChart({ points }: { points: TrendPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = points.length;
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => PAD.t + (1 - v / 10) * innerH;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.overall).toFixed(1)}`).join(" ");
  const area = n > 1 ? `${line} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";
  const h = hover != null ? points[hover] : null;
  const last = points[n - 1];
  const step = Math.max(1, Math.ceil(n / 8));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = n === 1 ? 0 : Math.round(((px - PAD.l) / innerW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div>
      <div className="chart">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Overall score for each of your ${n} answers, oldest to newest. Latest: ${last.overall} out of 10.`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.22 }} />
              <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          {[0, 4, 6, 8, 10].map((v) => (
            <g key={v}>
              <line
                x1={PAD.l}
                x2={W - PAD.r}
                y1={y(v)}
                y2={y(v)}
                className="c-grid"
                strokeDasharray={v === 0 || v === 10 ? undefined : "3 4"}
              />
              <text x={PAD.l - 10} y={y(v)} textAnchor="end" dominantBaseline="central" className="c-axis">
                {v}
              </text>
            </g>
          ))}
          {points.map((_, i) =>
            i % step === 0 || i === n - 1 ? (
              <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="c-axis">
                #{i + 1}
              </text>
            ) : null
          )}
          {area && <path d={area} fill="url(#trend-fill)" />}
          {h && hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="c-hover" />}
          <path d={line} className="c-line" />
          {points.map((p, i) => (
            <circle key={p.turn_id} cx={x(i)} cy={y(p.overall)} r={hover === i ? 6 : n > 40 ? 2.5 : 4} className="c-dot" />
          ))}
          <text x={x(n - 1) + 10} y={y(last.overall)} dominantBaseline="central" className="c-last">
            {last.overall}
          </text>
        </svg>
        {h && hover != null && (
          <div className="chart-tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(h.overall) / H) * 100}%` }}>
            <b>{h.overall} / 10</b> · answer #{hover + 1}
            <br />
            {TRACKS[h.track].label} · {new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            <span className="q">{h.question.length > 90 ? `${h.question.slice(0, 90)}…` : h.question}</span>
          </div>
        )}
      </div>
      <details style={{ marginTop: 10 }}>
        <summary className="small muted" style={{ cursor: "pointer" }}>
          View as table
        </summary>
        <div style={{ overflowX: "auto" }}>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Track</th>
                <th>Score</th>
                <th>Question</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p, i) => (
                <tr key={p.turn_id}>
                  <td>{i + 1}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{p.at.slice(0, 10)}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{TRACKS[p.track].label}</td>
                  <td>{p.overall}</td>
                  <td>{p.question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
