"use client";

import { useState } from "react";
import Link from "next/link";
import { Code2, MessagesSquare, Network } from "lucide-react";
import { COMPANIES } from "@/lib/coach/companies";
import { TRACKS, TRACK_LIST } from "@/lib/coach/rubrics";
import type { SessionSummary } from "@/lib/progress";
import type { TrackId } from "@/lib/types";
import { DeleteSessionButton } from "./actions";
import { LocalDate } from "./bits";
import { Score } from "./Dial";

const ICON: Record<TrackId, typeof Code2> = { behavioral: MessagesSquare, coding: Code2, system: Network };

export function SessionList({
  sessions,
  allowDelete = false,
  filterable = false,
}: {
  sessions: SessionSummary[];
  allowDelete?: boolean;
  filterable?: boolean;
}) {
  const [filter, setFilter] = useState<TrackId | "all">("all");
  const present = new Set(sessions.map((s) => s.track));
  const shown = filter === "all" ? sessions : sessions.filter((s) => s.track === filter);

  return (
    <>
      {filterable && present.size > 1 && (
        <div className="filters" role="group" aria-label="Filter by track">
          <button type="button" className="chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            All · {sessions.length}
          </button>
          {TRACK_LIST.filter((t) => present.has(t.id)).map((t) => (
            <button key={t.id} type="button" className="chip" aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>
              {t.label} · {sessions.filter((s) => s.track === t.id).length}
            </button>
          ))}
        </div>
      )}
      <div className="slist">
        {shown.map((s) => {
          const Icon = ICON[s.track];
          return (
            <div key={s.id} className="srow">
              <span className="srow-icon" aria-hidden>
                <Icon size={18} />
              </span>
              <Link href={`/session/${s.id}`} className="srow-main">
                <span className="srow-title">{s.first_question ?? "No questions yet"}</span>
                <span className="srow-meta">
                  <span>{TRACKS[s.track].label}</span>
                  <span className="sep" />
                  <span>{s.level}</span>
                  <span className="sep" />
                  <span>{COMPANIES[s.company].label}</span>
                  <span className="sep" />
                  <LocalDate iso={s.created_at} />
                  <span className="sep" />
                  <span>{s.answered === 0 ? "Not answered yet" : `${s.answered} answer${s.answered === 1 ? "" : "s"}`}</span>
                </span>
              </Link>
              <div className="srow-actions">
                {s.avg != null ? (
                  <Score value={s.avg} title="Average score for this session" />
                ) : (
                  <span className="tag accent">Open</span>
                )}
                {allowDelete && <DeleteSessionButton sessionId={s.id} />}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
