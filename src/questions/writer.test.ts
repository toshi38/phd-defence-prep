import { describe, it, expect, vi, beforeEach } from "vitest";
import type { QuestionPredictionOutput, SuggestedResponsesOutput } from "./types.js";
import * as fs from "fs";

vi.mock("fs", () => ({
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
}));

import {
  writeQuestionPrediction,
  formatQuestionsMarkdown,
  formatResponsesMarkdown,
} from "./writer.js";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function makeQuestionPredictionOutput(): QuestionPredictionOutput {
  return {
    metadata: {
      thesisTitle: "Machine Learning Approaches to Urban Planning",
      opponentName: "Prof. Smith",
      generatedAt: "2026-03-17T12:00:00Z",
      totalQuestions: 2,
      categoryBreakdown: {
        methodology: 1,
        literature: 1,
        contribution: 0,
        limitations: 0,
        future_work: 0,
      },
      likelihoodBreakdown: {
        very_likely: 1,
        likely: 1,
        possible: 0,
      },
      analysisInputs: {
        methodologyFindings: 8,
        literatureFindings: 5,
        logicFindings: 4,
        overlapHighRiskAreas: 3,
      },
    },
    questions: [
      {
        id: "Q-001",
        question: "Why did you use convenience sampling (n=45)?",
        category: "methodology",
        likelihood: "very_likely",
        likelihoodRationale: "Opponent published on sampling methodology",
        sourceFindings: ["METH-001"],
        sourceSections: ["sec-3.1"],
        opponentAngle: "Expert in sampling design",
        opponentPublications: ["10.1234/sampling-2023"],
        preparationGuidance: {
          keyPoints: ["Discuss access constraints", "Reference Table 3"],
          evidenceToReference: ["Section 3.2 demographics"],
          trapsToAvoid: ["Do not claim generalizability without qualification"],
        },
      },
      {
        id: "Q-002",
        question: "Why did you not cite Smith (2023) on transformer architectures?",
        category: "literature",
        likelihood: "likely",
        likelihoodRationale: "Uncited paper by opponent",
        sourceFindings: ["LIT-003"],
        sourceSections: ["sec-2.1"],
        opponentAngle: "This is the opponent's own paper",
        opponentPublications: ["10.1234/transformers-2023"],
        preparationGuidance: {
          keyPoints: ["Acknowledge the gap", "Explain scope decision"],
          evidenceToReference: ["Section 2.1 literature scope"],
          trapsToAvoid: ["Do not dismiss the paper as irrelevant"],
        },
      },
    ],
  };
}

function makeResponsesOutput(): SuggestedResponsesOutput {
  return {
    metadata: {
      thesisTitle: "Machine Learning Approaches to Urban Planning",
      opponentName: "Prof. Smith",
      generatedAt: "2026-03-17T12:00:00Z",
      totalResponses: 2,
      note: "Consult these only after attempting your own answer",
    },
    responses: [
      {
        questionId: "Q-001",
        response: "We chose convenience sampling because the target population was difficult to access...",
        keyArguments: ["Access constraints justified the approach"],
        supportingEvidence: ["Table 3.1 demographics comparison"],
        tone: "Acknowledge the limitation, then pivot to mitigation steps",
      },
      {
        questionId: "Q-002",
        response: "Thank you for pointing this out. Smith (2023) is indeed relevant...",
        keyArguments: ["Paper was published after our literature review cutoff"],
        supportingEvidence: ["Section 2.1 methodology scope statement"],
        tone: "Gracious acknowledgment, then explain scope decision",
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// formatQuestionsMarkdown
// ---------------------------------------------------------------------------

describe("formatQuestionsMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("# Predicted Defence Questions");
  });

  it("contains thesis title and opponent name", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("Machine Learning Approaches to Urban Planning");
    expect(md).toContain("Prof. Smith");
  });

  it("contains question IDs", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("Q-001");
    expect(md).toContain("Q-002");
  });

  it("contains category and likelihood labels", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("methodology");
    expect(md).toContain("very_likely");
  });

  it("contains preparation guidance sections", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("Key points to cover");
    expect(md).toContain("Evidence to reference");
    expect(md).toContain("Traps to avoid");
    expect(md).toContain("Discuss access constraints");
  });

  it("does NOT contain model answer text", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).not.toContain("We chose convenience sampling because");
    expect(md).not.toContain("Thank you for pointing this out");
  });

  it("contains spoiler-free footer note referencing suggested-responses.md", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("suggested-responses.md");
    expect(md).toContain("Try answering each question yourself first");
  });

  it("contains category breakdown summary table", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    expect(md).toContain("| Category | Count |");
  });

  it("groups questions by likelihood", () => {
    const md = formatQuestionsMarkdown(makeQuestionPredictionOutput());
    const veryLikelyIdx = md.indexOf("Very Likely Questions");
    const likelyIdx = md.indexOf("Likely Questions");
    expect(veryLikelyIdx).toBeGreaterThan(-1);
    expect(likelyIdx).toBeGreaterThan(-1);
    expect(veryLikelyIdx).toBeLessThan(likelyIdx);
  });
});

// ---------------------------------------------------------------------------
// formatResponsesMarkdown
// ---------------------------------------------------------------------------

describe("formatResponsesMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("# Suggested Responses");
  });

  it("contains spoiler warning note", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("Consult these only after attempting your own answer");
  });

  it("contains response text", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("We chose convenience sampling because");
  });

  it("contains key arguments", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("Access constraints justified the approach");
  });

  it("contains supporting evidence", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("Table 3.1 demographics comparison");
  });

  it("contains tone guidance", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("Acknowledge the limitation, then pivot to mitigation steps");
  });

  it("contains question IDs as headings", () => {
    const md = formatResponsesMarkdown(makeResponsesOutput());
    expect(md).toContain("## Q-001");
    expect(md).toContain("## Q-002");
  });
});

// ---------------------------------------------------------------------------
// writeQuestionPrediction
// ---------------------------------------------------------------------------

describe("writeQuestionPrediction", () => {
  const mockMkdirSync = vi.mocked(fs.mkdirSync);
  const mockWriteFileSync = vi.mocked(fs.writeFileSync);
  const mockReadFileSync = vi.mocked(fs.readFileSync);

  beforeEach(() => {
    mockMkdirSync.mockReset();
    mockWriteFileSync.mockReset();
    mockReadFileSync.mockReset();

    // Default status.json mock
    mockReadFileSync.mockReturnValue(
      JSON.stringify({
        questions_generated: false,
        last_updated: "2026-01-01T00:00:00Z",
      })
    );
  });

  it("creates the output directory with recursive mkdir", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    expect(mockMkdirSync).toHaveBeenCalledWith(
      expect.stringContaining("analysis/questions"),
      { recursive: true }
    );
  });

  it("writes predicted-questions.json", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    const jsonCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("predicted-questions.json")
    );
    expect(jsonCall).toBeDefined();
    const content = jsonCall![1] as string;
    expect(content.endsWith("\n")).toBe(true);
    const parsed = JSON.parse(content);
    expect(parsed.metadata.totalQuestions).toBe(2);
  });

  it("writes predicted-questions.md", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    const mdCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("predicted-questions.md")
    );
    expect(mdCall).toBeDefined();
    expect(mdCall![1]).toContain("# Predicted Defence Questions");
  });

  it("writes suggested-responses.json", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    const jsonCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("suggested-responses.json")
    );
    expect(jsonCall).toBeDefined();
    const content = jsonCall![1] as string;
    const parsed = JSON.parse(content);
    expect(parsed.metadata.totalResponses).toBe(2);
  });

  it("writes suggested-responses.md", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    const mdCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("suggested-responses.md")
    );
    expect(mdCall).toBeDefined();
    expect(mdCall![1]).toContain("# Suggested Responses");
  });

  it("returns success with all four file paths and directory", () => {
    const result = writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.paths.questionsJson).toContain("predicted-questions.json");
      expect(result.paths.questionsMd).toContain("predicted-questions.md");
      expect(result.paths.responsesJson).toContain("suggested-responses.json");
      expect(result.paths.responsesMd).toContain("suggested-responses.md");
      expect(result.paths.directory).toContain("analysis/questions");
    }
  });

  it("returns error when mkdirSync throws", () => {
    mockMkdirSync.mockImplementation(() => {
      throw new Error("Permission denied");
    });

    const result = writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Permission denied");
    }
  });

  it("updates status.json questions_generated to true", () => {
    writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    const statusWriteCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("status.json")
    );
    expect(statusWriteCall).toBeDefined();
    const statusContent = JSON.parse(statusWriteCall![1] as string);
    expect(statusContent.questions_generated).toBe(true);
  });

  it("succeeds even when status.json read fails (non-fatal)", () => {
    mockReadFileSync.mockImplementation(() => {
      throw new Error("File not found");
    });

    const result = writeQuestionPrediction(
      makeQuestionPredictionOutput(),
      makeResponsesOutput(),
      "/project",
      formatQuestionsMarkdown,
      formatResponsesMarkdown
    );

    expect(result.success).toBe(true);
  });
});
