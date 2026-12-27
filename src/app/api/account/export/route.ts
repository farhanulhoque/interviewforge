import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { requireUserApi } from "@/lib/auth";
import { getStore } from "@/lib/store";

/**
 * GET /api/account/export — downloads everything stored for the user as one
 * JSON file: the profile, every session, and every question, answer and piece
 * of feedback. This is a file download, so on success it does not use the
 * { data } envelope; errors still use the standard { error } shape.
 */
export async function GET() {
  try {
    const user = await requireUserApi();
    const store = await getStore();
    const [profile, sessions, turns] = await Promise.all([
      store.getProfile(user),
      store.listSessions(user.id),
      store.listAllTurns(user.id),
    ]);
    const body = JSON.stringify({ exported_at: new Date().toISOString(), profile, sessions, turns }, null, 2);
    const name = `interviewforge-export-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    }
    console.error("[export] failed:", e);
    return NextResponse.json({ error: { code: "internal", message: "Could not export your data." } }, { status: 500 });
  }
}
