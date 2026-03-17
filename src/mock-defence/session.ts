/**
 * Session lifecycle management for mock defence sessions.
 * Handles session creation, pending session detection, state persistence,
 * and session directory resolution.
 */

import {
  existsSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
} from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import { SessionStateSchema, type SessionState } from "./types.js";

const SESSIONS_DIR = "mock-sessions";

/**
 * Find existing in-progress session, if any.
 * Returns the most recent in_progress session, or null if none found.
 */
export function findPendingSession(basePath: string): SessionState | null {
  const sessionsDir = join(basePath, DEFENCE_DIR, SESSIONS_DIR);
  if (!existsSync(sessionsDir)) return null;

  const folders = readdirSync(sessionsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .reverse(); // most recent first

  for (const folder of folders) {
    const statePath = join(sessionsDir, folder, "session-state.json");
    if (!existsSync(statePath)) continue;
    try {
      const raw = JSON.parse(readFileSync(statePath, "utf-8"));
      const parsed = SessionStateSchema.safeParse(raw);
      if (parsed.success && parsed.data.status === "in_progress") {
        return parsed.data;
      }
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Create a new session folder with initial state.
 */
export function createSession(
  basePath: string,
  opponentSlug: string,
  opponentName: string,
  selectedQuestionIds: string[],
): SessionState {
  const sessionsDir = join(basePath, DEFENCE_DIR, SESSIONS_DIR);
  mkdirSync(sessionsDir, { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const existing = readdirSync(sessionsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.startsWith(today))
    .map((d) => d.name);
  const seq = String(existing.length + 1).padStart(2, "0");
  const sessionId = `${today}-${seq}`;

  const sessionFolder = join(sessionsDir, sessionId);
  mkdirSync(sessionFolder, { recursive: true });

  const now = new Date().toISOString();
  const state: SessionState = {
    sessionId,
    opponentSlug,
    opponentName,
    startedAt: now,
    lastUpdatedAt: now,
    status: "in_progress",
    totalQuestions: selectedQuestionIds.length,
    currentQuestionIndex: 0,
    selectedQuestionIds,
    answeredQuestionIds: [],
    skippedQuestionIds: [],
    movedOnQuestionIds: [],
  };

  writeFileSync(
    join(sessionFolder, "session-state.json"),
    JSON.stringify(state, null, 2) + "\n",
    "utf-8",
  );

  return state;
}

/**
 * Save updated session state.
 */
export function saveSessionState(
  basePath: string,
  state: SessionState,
): void {
  const statePath = join(
    basePath,
    DEFENCE_DIR,
    SESSIONS_DIR,
    state.sessionId,
    "session-state.json",
  );
  state.lastUpdatedAt = new Date().toISOString();
  writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf-8");
}

/**
 * Get the path to a session's directory.
 */
export function sessionDir(basePath: string, sessionId: string): string {
  return join(basePath, DEFENCE_DIR, SESSIONS_DIR, sessionId);
}
