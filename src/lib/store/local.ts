import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Profile, SessionRow, Turn } from "../types";
import type { Store } from "./types";

/**
 * Local store: everything in one JSON file at .data/db.json.
 *
 * This exists so the app runs with zero setup. It is for one person on one
 * machine; it is not safe for a deployed, multi-user app (use Supabase there).
 * Delete the .data folder to reset all local data.
 */

interface DB {
  profiles: Profile[];
  sessions: SessionRow[];
  turns: Turn[];
}

const FILE = path.join(process.cwd(), ".data", "db.json");

async function load(): Promise<DB> {
  try {
    const db = JSON.parse(await fs.readFile(FILE, "utf8")) as Partial<DB>;
    return { profiles: db.profiles ?? [], sessions: db.sessions ?? [], turns: db.turns ?? [] };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { profiles: [], sessions: [], turns: [] };
    throw e;
  }
}

async function save(db: DB): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, FILE);
}

// Requests are handled concurrently, so operations are queued one at a time
// to stop two writes from overwriting each other.
let queue: Promise<unknown> = Promise.resolve();
function withDb<T>(fn: (db: DB) => T, write = false): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const out = fn(db);
    if (write) await save(db);
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

const now = () => new Date().toISOString();

export const localStore: Store = {
  getProfile(user) {
    return withDb((db) => {
      let p = db.profiles.find((x) => x.id === user.id);
      if (!p) {
        p = { id: user.id, email: user.email, plan: "pro", stripe_customer_id: null, sessions_started: 0, created_at: now() };
        db.profiles.push(p);
      }
      // Files written before the lifetime counter existed: start from what is there.
      if (typeof p.sessions_started !== "number") {
        p.sessions_started = db.sessions.filter((s) => s.user_id === user.id).length;
      }
      return p;
    }, true);
  },

  createSession(userId, input) {
    return withDb((db) => {
      const s: SessionRow = { id: randomUUID(), user_id: userId, ...input, created_at: now() };
      db.sessions.push(s);
      const p = db.profiles.find((x) => x.id === userId);
      if (p) p.sessions_started = (Number(p.sessions_started) || 0) + 1;
      return s;
    }, true);
  },

  listSessions(userId) {
    return withDb((db) =>
      db.sessions.filter((s) => s.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at))
    );
  },

  getSession(userId, id) {
    return withDb((db) => db.sessions.find((s) => s.id === id && s.user_id === userId) ?? null);
  },

  countSessions(userId) {
    return withDb((db) => db.sessions.filter((s) => s.user_id === userId).length);
  },

  deleteSession(userId, id) {
    return withDb((db) => {
      db.sessions = db.sessions.filter((s) => !(s.id === id && s.user_id === userId));
      db.turns = db.turns.filter((t) => !(t.session_id === id && t.user_id === userId));
    }, true);
  },

  createTurn(userId, input) {
    return withDb((db) => {
      const t: Turn = {
        id: randomUUID(),
        user_id: userId,
        ...input,
        answer: null,
        input_mode: null,
        feedback: null,
        overall: null,
        created_at: now(),
        answered_at: null,
      };
      db.turns.push(t);
      return t;
    }, true);
  },

  getTurn(userId, id) {
    return withDb((db) => db.turns.find((t) => t.id === id && t.user_id === userId) ?? null);
  },

  listTurns(userId, sessionId) {
    return withDb((db) =>
      db.turns
        .filter((t) => t.session_id === sessionId && t.user_id === userId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
    );
  },

  listAllTurns(userId) {
    return withDb((db) =>
      db.turns.filter((t) => t.user_id === userId).sort((a, b) => a.created_at.localeCompare(b.created_at))
    );
  },

  deleteAllData(userId) {
    return withDb((db) => {
      db.sessions = db.sessions.filter((s) => s.user_id !== userId);
      db.turns = db.turns.filter((t) => t.user_id !== userId);
      db.profiles = db.profiles.filter((p) => p.id !== userId);
    }, true);
  },

  saveAnswer(userId, turnId, input) {
    return withDb((db) => {
      const t = db.turns.find((x) => x.id === turnId && x.user_id === userId);
      if (!t) throw new Error("Turn not found");
      t.answer = input.answer;
      t.input_mode = input.input_mode;
      t.feedback = input.feedback;
      t.overall = input.feedback.overall;
      t.answered_at = now();
      return t;
    }, true);
  },
};
