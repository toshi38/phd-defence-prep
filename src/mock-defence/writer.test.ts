import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fs from "fs";
import type { TranscriptEntry } from "./types.js";

vi.mock("fs", () => ({
  existsSync: vi.fn(),
  writeFileSync: vi.fn(),
  appendFileSync: vi.fn(),
}));

import {
  appendTranscriptEntry,
  writeSummary,
  writeReportCard,
  updateProgress,
} from "./writer.js";

const mockExistsSync = vi.mocked(fs.existsSync);
const mockWriteFileSync = vi.mocked(fs.writeFileSync);
const mockAppendFileSync = vi.mocked(fs.appendFileSync);

function makeTranscriptEntry(overrides?: Partial<TranscriptEntry>): TranscriptEntry {
  return {
    questionId: "Q-001",
    questionText: "Why did you use convenience sampling?",
    candidateAnswer: "We used convenience sampling because access was limited.",
    evaluation: "Good acknowledgment of limitations.",
    followUps: [],
    showedSuggestedResponse: false,
    ...overrides,
  };
}

beforeEach(() => {
  mockExistsSync.mockReset();
  mockWriteFileSync.mockReset();
  mockAppendFileSync.mockReset();
});

// ---------------------------------------------------------------------------
// appendTranscriptEntry
// ---------------------------------------------------------------------------

describe("appendTranscriptEntry", () => {
  it("creates transcript.md with header when file does not exist", () => {
    mockExistsSync.mockReturnValue(false);

    appendTranscriptEntry("/project", "2026-03-17-01", makeTranscriptEntry());

    expect(mockWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining("transcript.md"),
      "# Mock Defence Transcript\n\n",
      "utf-8",
    );
  });

  it("appends Q&A entry with question ID as H2 heading", () => {
    mockExistsSync.mockReturnValue(true);

    appendTranscriptEntry("/project", "2026-03-17-01", makeTranscriptEntry());

    const appendCall = mockAppendFileSync.mock.calls[0];
    const content = appendCall[1] as string;
    expect(content).toContain("## Q-001");
    expect(content).toContain("**Question:** Why did you use convenience sampling?");
    expect(content).toContain("**Your answer:**");
    expect(content).toContain("We used convenience sampling because access was limited.");
    expect(content).toContain("**Evaluation:**");
    expect(content).toContain("Good acknowledgment of limitations.");
  });

  it("includes follow-up section when followUps array is non-empty", () => {
    mockExistsSync.mockReturnValue(true);

    appendTranscriptEntry(
      "/project",
      "2026-03-17-01",
      makeTranscriptEntry({
        followUps: [
          {
            question: "How did you mitigate bias?",
            answer: "We compared demographics.",
            evaluation: "Solid mitigation strategy.",
          },
        ],
      }),
    );

    const content = mockAppendFileSync.mock.calls[0][1] as string;
    expect(content).toContain("### Follow-ups");
    expect(content).toContain("How did you mitigate bias?");
    expect(content).toContain("We compared demographics.");
    expect(content).toContain("Solid mitigation strategy.");
  });

  it("omits follow-up section when followUps is empty", () => {
    mockExistsSync.mockReturnValue(true);

    appendTranscriptEntry("/project", "2026-03-17-01", makeTranscriptEntry());

    const content = mockAppendFileSync.mock.calls[0][1] as string;
    expect(content).not.toContain("### Follow-ups");
  });

  it('includes "Suggested response was shown" note when showedSuggestedResponse is true', () => {
    mockExistsSync.mockReturnValue(true);

    appendTranscriptEntry(
      "/project",
      "2026-03-17-01",
      makeTranscriptEntry({ showedSuggestedResponse: true }),
    );

    const content = mockAppendFileSync.mock.calls[0][1] as string;
    expect(content).toContain("*Suggested response was shown after evaluation.*");
  });

  it('omits "Suggested response" note when showedSuggestedResponse is false', () => {
    mockExistsSync.mockReturnValue(true);

    appendTranscriptEntry("/project", "2026-03-17-01", makeTranscriptEntry());

    const content = mockAppendFileSync.mock.calls[0][1] as string;
    expect(content).not.toContain("Suggested response was shown");
  });
});

// ---------------------------------------------------------------------------
// writeSummary
// ---------------------------------------------------------------------------

describe("writeSummary", () => {
  it('writes summary.md with H1 "Mock Defence Summary"', () => {
    writeSummary("/project", "2026-03-17-01", {
      opponentName: "Prof. Smith",
      totalQuestions: 10,
      answered: 7,
      skipped: 2,
      movedOn: 1,
      strongAreas: ["methodology defence"],
      weakAreas: ["literature gaps"],
      studyFocus: ["transformer architectures"],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("# Mock Defence Summary");
  });

  it("includes opponent name, session date, and question counts", () => {
    writeSummary("/project", "2026-03-17-01", {
      opponentName: "Prof. Smith",
      totalQuestions: 10,
      answered: 7,
      skipped: 2,
      movedOn: 1,
      strongAreas: [],
      weakAreas: [],
      studyFocus: [],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("Prof. Smith");
    expect(content).toContain("2026-03-17-01");
    expect(content).toContain("7 answered");
    expect(content).toContain("2 skipped");
    expect(content).toContain("1 moved on");
  });

  it('includes "Strong Areas", "Areas for Improvement", and "Recommended Study Focus" sections', () => {
    writeSummary("/project", "2026-03-17-01", {
      opponentName: "Prof. Smith",
      totalQuestions: 10,
      answered: 7,
      skipped: 2,
      movedOn: 1,
      strongAreas: ["methodology defence"],
      weakAreas: ["literature gaps"],
      studyFocus: ["transformer architectures"],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("## Strong Areas");
    expect(content).toContain("- methodology defence");
    expect(content).toContain("## Areas for Improvement");
    expect(content).toContain("- literature gaps");
    expect(content).toContain("## Recommended Study Focus");
    expect(content).toContain("- transformer architectures");
  });
});

// ---------------------------------------------------------------------------
// writeReportCard
// ---------------------------------------------------------------------------

describe("writeReportCard", () => {
  it('writes report-card.md with H1 "Mock Defence Report Card"', () => {
    writeReportCard("/project", "2026-03-17-01", {
      skippedQuestions: [],
      movedOnQuestions: [],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("# Mock Defence Report Card");
  });

  it("lists skipped questions with IDs", () => {
    writeReportCard("/project", "2026-03-17-01", {
      skippedQuestions: [
        { id: "Q-003", question: "Why no control group?" },
      ],
      movedOnQuestions: [],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("- **Q-003:** Why no control group?");
  });

  it("lists moved-on questions with IDs and reasons", () => {
    writeReportCard("/project", "2026-03-17-01", {
      skippedQuestions: [],
      movedOnQuestions: [
        {
          id: "Q-005",
          question: "Discuss external validity",
          reason: "Ran out of time",
        },
      ],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("- **Q-005:** Discuss external validity");
    expect(content).toContain("*Reason:* Ran out of time");
  });

  it('shows "None" message when no skipped questions', () => {
    writeReportCard("/project", "2026-03-17-01", {
      skippedQuestions: [],
      movedOnQuestions: [],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("None -- you attempted every question!");
  });

  it('shows "None" message when no moved-on questions', () => {
    writeReportCard("/project", "2026-03-17-01", {
      skippedQuestions: [],
      movedOnQuestions: [],
    });

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("None -- you engaged fully with all follow-ups!");
  });
});

// ---------------------------------------------------------------------------
// updateProgress
// ---------------------------------------------------------------------------

describe("updateProgress", () => {
  it("writes progress.md with total sessions count and question coverage", () => {
    updateProgress(
      "/project",
      [
        {
          sessionId: "2026-03-17-01",
          date: "2026-03-17",
          opponentName: "Prof. Smith",
          answered: ["Q-001", "Q-002"],
          skipped: ["Q-003"],
          movedOn: [],
          totalQuestions: 3,
        },
      ],
      10,
    );

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("# Mock Defence Progress");
    expect(content).toContain("**Total sessions:** 1");
    expect(content).toContain("**Questions practiced:** 2/10");
    expect(content).toContain("**Questions attempted:** 3");
  });

  it("includes session history table with correct columns", () => {
    updateProgress(
      "/project",
      [
        {
          sessionId: "2026-03-17-01",
          date: "2026-03-17",
          opponentName: "Prof. Smith",
          answered: ["Q-001"],
          skipped: ["Q-002"],
          movedOn: ["Q-003"],
          totalQuestions: 3,
        },
        {
          sessionId: "2026-03-18-01",
          date: "2026-03-18",
          opponentName: "Prof. Jones",
          answered: ["Q-001", "Q-004"],
          skipped: [],
          movedOn: [],
          totalQuestions: 2,
        },
      ],
      10,
    );

    const content = mockWriteFileSync.mock.calls[0][1] as string;
    expect(content).toContain("## Session History");
    expect(content).toContain(
      "| Session | Date | Opponent | Answered | Skipped | Moved On |",
    );
    expect(content).toContain("| 2026-03-17-01 | 2026-03-17 | Prof. Smith | 1 | 1 | 1 |");
    expect(content).toContain("| 2026-03-18-01 | 2026-03-18 | Prof. Jones | 2 | 0 | 0 |");
  });
});
