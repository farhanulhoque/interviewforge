"use client";

import { useEffect, useState } from "react";

/** Renders a timestamp in the viewer's own time zone (the server may be in UTC). */
export function LocalDate({ iso, withTime = false }: { iso: string; withTime?: boolean }) {
  const [text, setText] = useState(iso.slice(0, 10));
  useEffect(() => {
    const d = new Date(iso);
    setText(
      d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) +
        (withTime ? `, ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : "")
    );
  }, [iso, withTime]);
  return <time dateTime={iso}>{text}</time>;
}
