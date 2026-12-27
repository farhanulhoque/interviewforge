import Link from "next/link";
import { FlaskConical } from "lucide-react";
import type { Modes } from "@/lib/types";

/** Tells you plainly when the coach is the demo stand-in rather than the real model. */
export function ModeNotice({ modes }: { modes: Modes }) {
  if (modes.ai === "anthropic") return null;
  return (
    <div className="banner" role="status">
      <FlaskConical size={18} />
      <div>
        <strong>Demo coach.</strong> No Anthropic API key is set, so questions come from a small built-in bank and
        scores are rough keyword heuristics, not real evaluations. Add <code>ANTHROPIC_API_KEY</code> to{" "}
        <code>.env.local</code> and restart to switch on the real coach. <Link href="/account">Setup status</Link>
      </div>
    </div>
  );
}
