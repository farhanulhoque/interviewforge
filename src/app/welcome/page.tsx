import { Landing } from "@/components/Landing";
import { freeSessionLimit } from "@/lib/config";

/** The landing page, reachable even when signed in (or in local mode, where you always are). */
export default function WelcomePage() {
  return <Landing freeLimit={freeSessionLimit()} />;
}
