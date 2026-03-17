import { describe, it, expect } from "vitest";
import {
  SessionStateSchema,
  SessionConfigSchema,
  TranscriptEntrySchema,
} from "./types.js";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function makeValidSessionState() {
  return {
    sessionId: "2026-03-17-01",
    opponentSlug: "prof-smith",
    opponentName: "Prof. Smith",
    startedAt: "2026-03-17T12:00:00Z",
    lastUpdatedAt: "2026-03-17T12:05:00Z",
    status: "in_progress" as const,
    totalQuestions: 10,
    currentQuestionIndex: 0,
    selectedQuestionIds: ["Q-001", "Q-002", "Q-003"],
    answeredQuestionIds: [],
    skippedQuestionIds: [],
    movedOnQuestionIds: [],
  };
}

function makeValidSessionConfig() {
  return {
    questionCount: 10,
    opponentSlug: "prof-smith",
  };
}

function makeValidTranscriptEntry() {
  return {
    questionId: "Q-001",
    questionText: "Why did you use convenience sampling?",
    candidateAnswer: "We chose convenience sampling because...",
    evaluation: "Good start, but consider discussing the limitations...",
    followUps: [
      {
        question: "How did you mitigate selection bias?",
        answer: "We performed post-hoc analysis...",
        evaluation: "Strong answer with specific evidence.",
      },
    ],
    showedSuggestedResponse: false,
  };
}

// ---------------------------------------------------------------------------
// SessionStateSchema
// ---------------------------------------------------------------------------

describe("SessionStateSchema", () => {
  it("accepts valid complete session state object", () => {
    const result = SessionStateSchema.safeParse(makeValidSessionState());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sessionId).toBe("2026-03-17-01");
      expect(result.data.status).toBe("in_progress");
      expect(result.data.currentQuestionIndex).toBe(0);
    }
  });

  it("rejects missing sessionId", () => {
    const { sessionId: _, ...missing } = makeValidSessionState();
    const result = SessionStateSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects invalid status value", () => {
    const result = SessionStateSchema.safeParse({
      ...makeValidSessionState(),
      status: "paused",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all valid status values: in_progress, completed, abandoned", () => {
    for (const status of ["in_progress", "completed", "abandoned"]) {
      const result = SessionStateSchema.safeParse({
        ...makeValidSessionState(),
        status,
      });
      expect(result.success).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// SessionConfigSchema
// ---------------------------------------------------------------------------

describe("SessionConfigSchema", () => {
  it("accepts valid config with questionCount and opponentSlug", () => {
    const result = SessionConfigSchema.safeParse(makeValidSessionConfig());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.questionCount).toBe(10);
      expect(result.data.opponentSlug).toBe("prof-smith");
    }
  });

  it("applies default questionCount of 10 when omitted", () => {
    const result = SessionConfigSchema.safeParse({
      opponentSlug: "prof-smith",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.questionCount).toBe(10);
    }
  });

  it("rejects questionCount < 1", () => {
    const result = SessionConfigSchema.safeParse({
      ...makeValidSessionConfig(),
      questionCount: 0,
    });
    expect(result.success).toBe(false);
  });

  it("rejects questionCount > 50", () => {
    const result = SessionConfigSchema.safeParse({
      ...makeValidSessionConfig(),
      questionCount: 51,
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TranscriptEntrySchema
// ---------------------------------------------------------------------------

describe("TranscriptEntrySchema", () => {
  it("accepts valid entry with followUps array", () => {
    const result = TranscriptEntrySchema.safeParse(makeValidTranscriptEntry());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.questionId).toBe("Q-001");
      expect(result.data.followUps).toHaveLength(1);
    }
  });

  it("accepts entry without followUps (empty array default)", () => {
    const { followUps: _, ...entry } = makeValidTranscriptEntry();
    const result = TranscriptEntrySchema.safeParse(entry);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.followUps).toHaveLength(0);
    }
  });
});
