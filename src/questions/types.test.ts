import { describe, it, expect } from "vitest";
import {
  QuestionCategorySchema,
  LikelihoodSchema,
  PreparationGuidanceSchema,
  PredictedQuestionSchema,
  SuggestedResponseSchema,
  QuestionPredictionMetadataSchema,
  QuestionPredictionOutputSchema,
  SuggestedResponsesOutputSchema,
} from "./types.js";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function makeValidPreparationGuidance() {
  return {
    keyPoints: ["Discuss power analysis", "Reference Table 3"],
    evidenceToReference: ["Figure 4.1", "Section 3.2 results"],
    trapsToAvoid: ["Do not claim causal relationship"],
  };
}

function makeValidQuestion() {
  return {
    id: "Q-001",
    question:
      "Why did you use convenience sampling (n=45) instead of stratified random sampling?",
    category: "methodology" as const,
    likelihood: "very_likely" as const,
    likelihoodRationale:
      "Opponent has published extensively on sampling methodology and the overlap analysis shows strong overlap in Section 3.1",
    sourceFindings: ["METH-001", "OVERLAP-003"],
    sourceSections: ["sec-3.1", "sec-3.2"],
    opponentAngle:
      "Opponent's 2023 paper directly critiques convenience sampling in similar study designs",
    opponentPublications: ["10.1234/sampling-2023"],
    preparationGuidance: makeValidPreparationGuidance(),
  };
}

function makeValidResponse() {
  return {
    questionId: "Q-001",
    response:
      "We chose convenience sampling because the target population was difficult to access through random sampling methods...",
    keyArguments: [
      "Access constraints justified the approach",
      "Post-hoc analysis confirmed representativeness",
    ],
    supportingEvidence: ["Table 3.1 demographics comparison", "Section 3.2.1"],
    tone: "Acknowledge the limitation, then pivot to mitigation steps taken",
  };
}

function makeValidMetadata() {
  return {
    thesisTitle: "Machine Learning Approaches to Urban Planning",
    opponentName: "Prof. Smith",
    generatedAt: "2026-03-17T12:00:00Z",
    totalQuestions: 20,
    categoryBreakdown: {
      methodology: 6,
      literature: 4,
      contribution: 4,
      limitations: 3,
      future_work: 3,
    },
    likelihoodBreakdown: {
      very_likely: 5,
      likely: 10,
      possible: 5,
    },
    analysisInputs: {
      methodologyFindings: 8,
      literatureFindings: 5,
      logicFindings: 4,
      overlapHighRiskAreas: 3,
    },
  };
}

function makeValidQuestionPredictionOutput() {
  return {
    metadata: makeValidMetadata(),
    questions: [makeValidQuestion()],
  };
}

function makeValidSuggestedResponsesOutput() {
  return {
    metadata: {
      thesisTitle: "Machine Learning Approaches to Urban Planning",
      opponentName: "Prof. Smith",
      generatedAt: "2026-03-17T12:00:00Z",
      totalResponses: 1,
      note: "Consult these only after attempting your own answer",
    },
    responses: [makeValidResponse()],
  };
}

// ---------------------------------------------------------------------------
// QuestionCategorySchema
// ---------------------------------------------------------------------------

describe("QuestionCategorySchema", () => {
  it("accepts valid category values", () => {
    for (const value of [
      "methodology",
      "literature",
      "contribution",
      "limitations",
      "future_work",
    ]) {
      const result = QuestionCategorySchema.safeParse(value);
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid category", () => {
    const result = QuestionCategorySchema.safeParse("invalid");
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// LikelihoodSchema
// ---------------------------------------------------------------------------

describe("LikelihoodSchema", () => {
  it("accepts valid likelihood values", () => {
    for (const value of ["very_likely", "likely", "possible"]) {
      const result = LikelihoodSchema.safeParse(value);
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid likelihood", () => {
    const result = LikelihoodSchema.safeParse("unlikely");
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// PreparationGuidanceSchema
// ---------------------------------------------------------------------------

describe("PreparationGuidanceSchema", () => {
  it("validates a complete guidance object", () => {
    const result = PreparationGuidanceSchema.safeParse(
      makeValidPreparationGuidance()
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.keyPoints).toHaveLength(2);
      expect(result.data.evidenceToReference).toHaveLength(2);
      expect(result.data.trapsToAvoid).toHaveLength(1);
    }
  });

  it("rejects object missing keyPoints", () => {
    const { keyPoints: _, ...missing } = makeValidPreparationGuidance();
    const result = PreparationGuidanceSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects object missing evidenceToReference", () => {
    const { evidenceToReference: _, ...missing } =
      makeValidPreparationGuidance();
    const result = PreparationGuidanceSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects object missing trapsToAvoid", () => {
    const { trapsToAvoid: _, ...missing } = makeValidPreparationGuidance();
    const result = PreparationGuidanceSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// PredictedQuestionSchema
// ---------------------------------------------------------------------------

describe("PredictedQuestionSchema", () => {
  it("validates a complete question", () => {
    const result = PredictedQuestionSchema.safeParse(makeValidQuestion());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.id).toBe("Q-001");
      expect(result.data.category).toBe("methodology");
      expect(result.data.likelihood).toBe("very_likely");
      expect(result.data.sourceFindings).toEqual(["METH-001", "OVERLAP-003"]);
      expect(result.data.opponentPublications).toEqual([
        "10.1234/sampling-2023",
      ]);
    }
  });

  it("rejects question missing id", () => {
    const { id: _, ...missing } = makeValidQuestion();
    const result = PredictedQuestionSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects question missing question text", () => {
    const { question: _, ...missing } = makeValidQuestion();
    const result = PredictedQuestionSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects question missing category", () => {
    const { category: _, ...missing } = makeValidQuestion();
    const result = PredictedQuestionSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects question with invalid category", () => {
    const result = PredictedQuestionSchema.safeParse({
      ...makeValidQuestion(),
      category: "invalid",
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// SuggestedResponseSchema
// ---------------------------------------------------------------------------

describe("SuggestedResponseSchema", () => {
  it("validates a complete response", () => {
    const result = SuggestedResponseSchema.safeParse(makeValidResponse());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.questionId).toBe("Q-001");
      expect(result.data.keyArguments).toHaveLength(2);
      expect(result.data.supportingEvidence).toHaveLength(2);
      expect(result.data.tone).toContain("Acknowledge");
    }
  });

  it("rejects response missing questionId", () => {
    const { questionId: _, ...missing } = makeValidResponse();
    const result = SuggestedResponseSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects response missing response text", () => {
    const { response: _, ...missing } = makeValidResponse();
    const result = SuggestedResponseSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// QuestionPredictionMetadataSchema
// ---------------------------------------------------------------------------

describe("QuestionPredictionMetadataSchema", () => {
  it("validates complete metadata", () => {
    const result = QuestionPredictionMetadataSchema.safeParse(
      makeValidMetadata()
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.totalQuestions).toBe(20);
      expect(result.data.categoryBreakdown.methodology).toBe(6);
      expect(result.data.likelihoodBreakdown.very_likely).toBe(5);
      expect(result.data.analysisInputs.methodologyFindings).toBe(8);
    }
  });

  it("rejects metadata missing thesisTitle", () => {
    const { thesisTitle: _, ...missing } = makeValidMetadata();
    const result = QuestionPredictionMetadataSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });

  it("rejects metadata missing analysisInputs", () => {
    const { analysisInputs: _, ...missing } = makeValidMetadata();
    const result = QuestionPredictionMetadataSchema.safeParse(missing);
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// QuestionPredictionOutputSchema
// ---------------------------------------------------------------------------

describe("QuestionPredictionOutputSchema", () => {
  it("validates full output with metadata and questions", () => {
    const result = QuestionPredictionOutputSchema.safeParse(
      makeValidQuestionPredictionOutput()
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.questions).toHaveLength(1);
      expect(result.data.metadata.totalQuestions).toBe(20);
    }
  });

  it("rejects output missing metadata", () => {
    const result = QuestionPredictionOutputSchema.safeParse({
      questions: [makeValidQuestion()],
    });
    expect(result.success).toBe(false);
  });

  it("rejects output missing questions array", () => {
    const result = QuestionPredictionOutputSchema.safeParse({
      metadata: makeValidMetadata(),
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// SuggestedResponsesOutputSchema
// ---------------------------------------------------------------------------

describe("SuggestedResponsesOutputSchema", () => {
  it("validates full responses output with metadata and responses", () => {
    const result = SuggestedResponsesOutputSchema.safeParse(
      makeValidSuggestedResponsesOutput()
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.responses).toHaveLength(1);
      expect(result.data.metadata.note).toContain("after attempting");
      expect(result.data.metadata.totalResponses).toBe(1);
    }
  });

  it("rejects responses output missing metadata note", () => {
    const output = makeValidSuggestedResponsesOutput();
    const { note: _, ...metadataWithoutNote } = output.metadata;
    const result = SuggestedResponsesOutputSchema.safeParse({
      ...output,
      metadata: metadataWithoutNote,
    });
    expect(result.success).toBe(false);
  });

  it("rejects responses output missing responses array", () => {
    const result = SuggestedResponsesOutputSchema.safeParse({
      metadata: makeValidSuggestedResponsesOutput().metadata,
    });
    expect(result.success).toBe(false);
  });
});
