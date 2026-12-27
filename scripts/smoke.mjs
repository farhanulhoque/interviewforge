// End-to-end check of the API. Start the app first (npm run dev), then: npm run smoke
// Works in local mode. With Supabase on, the API needs a login cookie, so this will report 401.
const BASE = process.env.BASE_URL || "http://localhost:3000";
let failed = 0;

async function call(method, path, json) {
  const res = await fetch(BASE + path, {
    method,
    headers: json ? { "Content-Type": "application/json" } : undefined,
    body: json ? JSON.stringify(json) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, data: body.data, error: body.error };
}

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
}

const ANSWER =
  "The situation was that our checkout service had frequent incidents. My task was to cut them down. " +
  "First I measured where failures came from, then I proposed and built a retry queue, and I decided to add alerting. " +
  "The result was that incidents dropped by 60% over a quarter and on-call pages fell from 14 to 5 a month. " +
  "In hindsight I should have involved the payments team earlier; that is the tradeoff I learned from and next time I would do it differently. " +
  "I led the rollout myself, wrote the runbook, and talked to each team that depended on the service so the change landed without surprises.";

const me = await call("GET", "/api/me");
check("GET /api/me", me.status === 200 && me.data?.modes, `ai=${me.data?.modes?.ai}, storage=${me.data?.modes?.storage}`);
if (me.status === 401) {
  console.log("Supabase is on, so the API needs a signed-in browser session. Smoke test only covers local mode.");
  process.exit(1);
}

const usedBefore = me.data.entitlements.sessions_used;

const bad = await call("POST", "/api/sessions", { track: "nope" });
check("rejects an invalid session request", bad.status === 400 && bad.error?.code === "bad_request");

const s = await call("POST", "/api/sessions", { track: "behavioral", level: "Senior", company: "google", role: "Software Engineer" });
check("POST /api/sessions", s.status === 200 && s.data?.turns?.length === 1, s.data?.turns?.[0]?.question?.slice(0, 50));
const sessionId = s.data.id;
const t1 = s.data.turns[0];

const empty = await call("POST", `/api/turns/${t1.id}/answer`, { answer: "   " });
check("rejects an empty answer", empty.status === 400);

const a1 = await call("POST", `/api/turns/${t1.id}/answer`, { answer: ANSWER, input_mode: "typed" });
const fb = a1.data?.feedback;
check("POST answer returns feedback", a1.status === 200 && fb?.dimensions?.length === 4 && fb.followup, `overall=${fb?.overall}`);
check("overall is 0-10 and stored on the turn", typeof fb?.overall === "number" && fb.overall >= 0 && fb.overall <= 10 && a1.data.overall === fb.overall);

const twice = await call("POST", `/api/turns/${t1.id}/answer`, { answer: ANSWER });
check("cannot answer the same question twice", twice.status === 409);

const f = await call("POST", `/api/sessions/${sessionId}/question`, { followup_of: t1.id });
check("follow-up becomes the next question", f.status === 200 && f.data?.kind === "followup" && f.data.parent_turn_id === t1.id && f.data.question === fb.followup);

const again = await call("POST", `/api/sessions/${sessionId}/question`, {});
check("asking again returns the open question, not a second one", again.data?.id === f.data.id);

const a2 = await call("POST", `/api/turns/${f.data.id}/answer`, { answer: "I measured it with the incident dashboard.", input_mode: "voice" });
check("short follow-up answer scores low", a2.status === 200 && a2.data.feedback.overall <= 3, `overall=${a2.data?.feedback?.overall}`);

const n = await call("POST", `/api/sessions/${sessionId}/question`, {});
check("new question differs from the first", n.status === 200 && n.data.kind === "main" && n.data.question !== t1.question);

const got = await call("GET", `/api/sessions/${sessionId}`);
check("session persists with 3 turns", got.data?.turns?.length === 3);

const list = await call("GET", "/api/sessions");
check("GET /api/sessions lists it with stats", list.data?.some((x) => x.id === sessionId && x.answered === 2));

const p = await call("GET", "/api/progress");
check("GET /api/progress", p.status === 200 && p.data.answered >= 2 && p.data.trend.length >= 2, `recent_avg=${p.data?.recent_avg}`);
// A weak answer is listed for a redo unless that same question was already passed in an earlier session.
const passedBefore = p.data.trend.some((t) => t.question === f.data.question && t.overall >= 6);
check("weak follow-up is resurfaced", passedBefore || p.data.resurface.some((r) => r.question === f.data.question));
check("redo list only holds weak answers", p.data.resurface.every((r) => r.overall < 6));

const retry = await call("POST", "/api/sessions", { retry_turn_id: f.data.id });
check("retry starts a session with the same question", retry.status === 200 && retry.data.turns[0].question === f.data.question);

const tr = await call("POST", "/api/transcribe");
check("transcribe reports clearly when not configured", [501, 400].includes(tr.status), `status=${tr.status}`);

const missing = await call("GET", "/api/sessions/does-not-exist");
check("unknown session is a 404", missing.status === 404);

for (const id of [sessionId, retry.data.id]) await call("DELETE", `/api/sessions/${id}`);
const after = await call("GET", `/api/sessions/${sessionId}`);
check("delete removes the session", after.status === 404);

const me2 = await call("GET", "/api/me");
check(
  "deleting sessions does not give free sessions back",
  me2.data?.entitlements?.sessions_used >= usedBefore + 2,
  `used ${usedBefore} -> ${me2.data?.entitlements?.sessions_used}`
);

const exp = await fetch(BASE + "/api/account/export");
const dump = await exp.json().catch(() => null);
check(
  "export downloads the user's data",
  exp.status === 200 && /attachment/.test(exp.headers.get("content-disposition") ?? "") && Array.isArray(dump?.sessions) && Array.isArray(dump?.turns)
);

const noConfirm = await call("DELETE", "/api/account", { confirm: "nope" });
check("account deletion requires typing DELETE", noConfirm.status === 400);

for (const path of ["/", "/welcome", "/history", "/progress", "/account", "/privacy", "/terms"]) {
  const r = await fetch(BASE + path);
  check(`page ${path} renders`, r.status === 200);
}
const nf = await fetch(BASE + "/no-such-page");
check("unknown page is a 404", nf.status === 404);

console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exit(failed ? 1 : 0);
