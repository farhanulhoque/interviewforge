import Link from "next/link";
import { History, Plus } from "lucide-react";
import { SessionList } from "@/components/SessionList";
import { requireUserPage } from "@/lib/auth";
import { summarizeSessions } from "@/lib/progress";
import { getStore } from "@/lib/store";

export const metadata = { title: "History" };

/** Every past session, newest first. */
export default async function HistoryPage() {
  const user = await requireUserPage();
  const store = await getStore();
  const [sessions, turns] = await Promise.all([store.listSessions(user.id), store.listAllTurns(user.id)]);
  const list = summarizeSessions(sessions, turns);
  const answered = list.reduce((n, s) => n + s.answered, 0);

  return (
    <div className="page narrow">
      <header className="ph rise">
        <div>
          <span className="eyebrow plain">
            {list.length} session{list.length === 1 ? "" : "s"} · {answered} answer{answered === 1 ? "" : "s"}
          </span>
          <h1 className="display">History</h1>
          <p className="lede">Reread your answers and feedback, or pick up a session where you left off.</p>
        </div>
        <Link href="/" className="btn">
          <Plus size={17} /> New interview
        </Link>
      </header>
      {list.length ? (
        <div className="rise rise-1">
          <SessionList sessions={list} allowDelete filterable />
        </div>
      ) : (
        <div className="empty rise rise-1">
          <span className="empty-icon">
            <History size={24} />
          </span>
          <h3 className="h3">No sessions yet</h3>
          <p>Every interview you do is saved here, with your answers and the full feedback.</p>
          <Link href="/" className="btn">
            Start your first interview
          </Link>
        </div>
      )}
    </div>
  );
}
