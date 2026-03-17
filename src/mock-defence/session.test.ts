import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fs from "fs";

vi.mock("fs", () => ({
  existsSync: vi.fn(),
  readdirSync: vi.fn(),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
}));

import {
  findPendingSession,
  createSession,
  saveSessionState,
  sessionDir,
} from "./session.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const mockExistsSync = vi.mocked(fs.existsSync);
const mockReaddirSync = vi.mocked(fs.readdirSync);
const mockMkdirSync = vi.mocked(fs.mkdirSync);
const mockWriteFileSync = vi.mocked(fs.writeFileSync);
const mockReadFileSync = vi.mocked(fs.readFileSync);

function makeValidState(overrides: Record<string, unknown> = {}) {
  return {
    sessionId: "2026-03-17-01",
    opponentSlug: "prof-smith",
    opponentName: "Prof. Smith",
    startedAt: "2026-03-17T12:00:00Z",
    lastUpdatedAt: "2026-03-17T12:05:00Z",
    status: "in_progress",
    totalQuestions: 10,
    currentQuestionIndex: 3,
    selectedQuestionIds: ["Q-001", "Q-002", "Q-003"],
    answeredQuestionIds: ["Q-001", "Q-002"],
    skippedQuestionIds: ["Q-003"],
    movedOnQuestionIds: [],
    ...overrides,
  };
}

/** Helper: create a mock Dirent-like object */
function makeDirent(name: string, isDir = true) {
  return { name, isDirectory: () => isDir } as fs.Dirent;
}

beforeEach(() => {
  mockExistsSync.mockReset();
  mockReaddirSync.mockReset();
  mockMkdirSync.mockReset();
  mockWriteFileSync.mockReset();
  mockReadFileSync.mockReset();
});

// ---------------------------------------------------------------------------
// findPendingSession
// ---------------------------------------------------------------------------

describe("findPendingSession", () => {
  it("returns null when mock-sessions directory does not exist", () => {
    mockExistsSync.mockReturnValue(false);
    const result = findPendingSession("/project");
    expect(result).toBeNull();
  });

  it("returns null when no session-state.json files exist", () => {
    mockExistsSync.mockImplementation((p) => {
      if (String(p).endsWith("mock-sessions")) return true;
      return false; // no session-state.json
    });
    mockReaddirSync.mockReturnValue([makeDirent("2026-03-17-01")] as any);
    const result = findPendingSession("/project");
    expect(result).toBeNull();
  });

  it("returns the most recent in_progress session state", () => {
    const olderState = makeValidState({
      sessionId: "2026-03-16-01",
      status: "in_progress",
    });
    const newerState = makeValidState({
      sessionId: "2026-03-17-01",
      status: "in_progress",
    });

    mockExistsSync.mockReturnValue(true);
    mockReaddirSync.mockReturnValue([
      makeDirent("2026-03-16-01"),
      makeDirent("2026-03-17-01"),
    ] as any);
    mockReadFileSync.mockImplementation((p) => {
      const path = String(p);
      if (path.includes("2026-03-17-01")) return JSON.stringify(newerState);
      if (path.includes("2026-03-16-01")) return JSON.stringify(olderState);
      throw new Error("File not found");
    });

    const result = findPendingSession("/project");
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe("2026-03-17-01");
  });

  it("skips sessions with status completed", () => {
    const completedState = makeValidState({
      sessionId: "2026-03-17-01",
      status: "completed",
    });
    const inProgressState = makeValidState({
      sessionId: "2026-03-16-01",
      status: "in_progress",
    });

    mockExistsSync.mockReturnValue(true);
    mockReaddirSync.mockReturnValue([
      makeDirent("2026-03-16-01"),
      makeDirent("2026-03-17-01"),
    ] as any);
    mockReadFileSync.mockImplementation((p) => {
      const path = String(p);
      if (path.includes("2026-03-17-01"))
        return JSON.stringify(completedState);
      if (path.includes("2026-03-16-01"))
        return JSON.stringify(inProgressState);
      throw new Error("File not found");
    });

    const result = findPendingSession("/project");
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe("2026-03-16-01");
  });

  it("skips sessions with invalid JSON in session-state.json", () => {
    const validState = makeValidState({
      sessionId: "2026-03-16-01",
      status: "in_progress",
    });

    mockExistsSync.mockReturnValue(true);
    mockReaddirSync.mockReturnValue([
      makeDirent("2026-03-16-01"),
      makeDirent("2026-03-17-01"),
    ] as any);
    mockReadFileSync.mockImplementation((p) => {
      const path = String(p);
      if (path.includes("2026-03-17-01")) return "{ invalid json";
      if (path.includes("2026-03-16-01")) return JSON.stringify(validState);
      throw new Error("File not found");
    });

    const result = findPendingSession("/project");
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe("2026-03-16-01");
  });
});

// ---------------------------------------------------------------------------
// createSession
// ---------------------------------------------------------------------------

describe("createSession", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-17T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates session folder with correct date-based naming (YYYY-MM-DD-01)", () => {
    mockReaddirSync.mockReturnValue([] as any);

    const state = createSession("/project", "prof-smith", "Prof. Smith", [
      "Q-001",
      "Q-002",
    ]);

    expect(state.sessionId).toBe("2026-03-17-01");
    expect(mockMkdirSync).toHaveBeenCalledWith(
      expect.stringContaining("2026-03-17-01"),
      { recursive: true },
    );
  });

  it("increments sequence number when same-day sessions exist (YYYY-MM-DD-02)", () => {
    mockReaddirSync.mockReturnValue([
      makeDirent("2026-03-17-01"),
    ] as any);

    const state = createSession("/project", "prof-smith", "Prof. Smith", [
      "Q-001",
    ]);

    expect(state.sessionId).toBe("2026-03-17-02");
  });

  it("writes session-state.json with all required fields", () => {
    mockReaddirSync.mockReturnValue([] as any);

    createSession("/project", "prof-smith", "Prof. Smith", ["Q-001", "Q-002"]);

    const writeCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("session-state.json"),
    );
    expect(writeCall).toBeDefined();
    const written = JSON.parse(writeCall![1] as string);
    expect(written.sessionId).toBe("2026-03-17-01");
    expect(written.opponentSlug).toBe("prof-smith");
    expect(written.opponentName).toBe("Prof. Smith");
    expect(written.selectedQuestionIds).toEqual(["Q-001", "Q-002"]);
    expect(written.status).toBe("in_progress");
    expect(written.totalQuestions).toBe(2);
  });

  it("returns SessionState with status in_progress and currentQuestionIndex 0", () => {
    mockReaddirSync.mockReturnValue([] as any);

    const state = createSession("/project", "prof-smith", "Prof. Smith", [
      "Q-001",
    ]);

    expect(state.status).toBe("in_progress");
    expect(state.currentQuestionIndex).toBe(0);
    expect(state.answeredQuestionIds).toEqual([]);
    expect(state.skippedQuestionIds).toEqual([]);
    expect(state.movedOnQuestionIds).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// saveSessionState
// ---------------------------------------------------------------------------

describe("saveSessionState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-17T14:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes updated JSON and sets lastUpdatedAt to current time", () => {
    const state = makeValidState() as any;
    saveSessionState("/project", state);

    expect(mockWriteFileSync).toHaveBeenCalledTimes(1);
    const writeCall = mockWriteFileSync.mock.calls[0];
    expect(writeCall[0]).toContain("session-state.json");
    const written = JSON.parse(writeCall[1] as string);
    expect(written.lastUpdatedAt).toBe("2026-03-17T14:00:00.000Z");
  });
});

// ---------------------------------------------------------------------------
// sessionDir
// ---------------------------------------------------------------------------

describe("sessionDir", () => {
  it("returns correct path: {basePath}/.defence/mock-sessions/{sessionId}", () => {
    const result = sessionDir("/project", "2026-03-17-01");
    expect(result).toBe("/project/.defence/mock-sessions/2026-03-17-01");
  });
});
