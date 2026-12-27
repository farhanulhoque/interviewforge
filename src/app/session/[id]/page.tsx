import { notFound } from "next/navigation";
import { InterviewRoom } from "@/components/InterviewRoom";
import { ModeNotice } from "@/components/ModeNotice";
import { requireUserPage } from "@/lib/auth";
import { getModes } from "@/lib/config";
import { getStore } from "@/lib/store";

export const metadata = { title: "Interview" };

/** One interview session: resume it if a question is open, or review it. */
export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUserPage();
  const store = await getStore();
  const session = await store.getSession(user.id, id);
  if (!session) notFound();
  const turns = await store.listTurns(user.id, id);
  const modes = getModes();

  return (
    <div className="page narrow">
      <ModeNotice modes={modes} />
      <InterviewRoom session={{ ...session, turns }} modes={modes} />
    </div>
  );
}
