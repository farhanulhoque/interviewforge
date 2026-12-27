"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

/** Shown when a page fails to render. Details go to the console, not the screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="page">
      <div className="center">
        <div className="big-num">!</div>
        <h1 className="display">Something went wrong.</h1>
        <p className="lede">It wasn&apos;t you. Try again, and if it keeps happening, come back in a few minutes.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <button className="btn" onClick={reset}>
            <RotateCcw size={16} /> Try again
          </button>
          <Link href="/" className="btn ghost">
            Go home
          </Link>
        </div>
        {error.digest && <p className="meta">Reference {error.digest}</p>}
      </div>
    </div>
  );
}
