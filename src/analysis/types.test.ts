import { describe, it, expect } from "vitest";
import {
  SeveritySchema,
  ConfidenceSchema,
  AnalysisMetadataSchema,
  BaseFindingSchema,
} from "./types.js";
import { MethodologyFindingSchema } from "./methodology.js";
import { LiteratureFindingSchema } from "./literature.js";
import { LogicFindingSchema } from "./logic.js";
import {
  OverlapAnalysisSchema,
  ThemeChapterIntersectionSchema,
  HighRiskAreaSchema,
} from "./overlap.js";

describe("SeveritySchema", () => {
  it("parses valid severity values", () => {
    expect(SeveritySchema.parse("critical")).toBe("critical");
    expect(SeveritySchema.parse("major")).toBe("major");
    expect(SeveritySchema.parse("minor")).toBe("minor");
  });

  it("rejects invalid severity value", () => {
    expect(() => SeveritySchema.parse("unknown")).toThrow();
  });
});

describe("ConfidenceSchema", () => {
  it("parses valid confidence values", () => {
    expect(ConfidenceSchema.parse("high")).toBe("high");
    expect(ConfidenceSchema.parse("medium")).toBe("medium");
    expect(ConfidenceSchema.parse("low")).toBe("low");
  });

  it("rejects invalid confidence value", () => {
    expect(() => ConfidenceSchema.parse("extreme")).toThrow();
  });
});

describe("AnalysisMetadataSchema", () => {
  it("parses valid metadata object", () => {
    const metadata = {
      analysisType: "methodology",
      thesisTitle: "T",
      opponentName: "O",
      analyzedAt: "2026-01-01",
      sectionsCovered: 5,
      totalFindings: 3,
    };
    const result = AnalysisMetadataSchema.parse(metadata);
    expect(result.analysisType).toBe("methodology");
    expect(result.sectionsCovered).toBe(5);
  });

  it("rejects invalid analysisType", () => {
    expect(() =>
      AnalysisMetadataSchema.parse({
        analysisType: "invalid",
        thesisTitle: "T",
        opponentName: "O",
        analyzedAt: "2026-01-01",
        sectionsCovered: 5,
        totalFindings: 3,
      })
    ).toThrow();
  });

  it("rejects missing required fields", () => {
    expect(() =>
      AnalysisMetadataSchema.parse({ analysisType: "methodology" })
    ).toThrow();
  });
});

describe("BaseFindingSchema", () => {
  const validFinding = {
    id: "X-001",
    sectionIds: ["sec-1"],
    sectionTitles: ["Intro"],
    description: "test",
    severity: "major",
    confidence: "high",
    quote: null,
    recommendation: "fix",
  };

  it("parses a complete valid finding", () => {
    const result = BaseFindingSchema.parse(validFinding);
    expect(result.id).toBe("X-001");
    expect(result.quote).toBeNull();
  });

  it("parses finding with quote as string", () => {
    const result = BaseFindingSchema.parse({
      ...validFinding,
      quote: "some thesis text",
    });
    expect(result.quote).toBe("some thesis text");
  });

  it("rejects finding with missing required fields", () => {
    expect(() => BaseFindingSchema.parse({ id: "X-001" })).toThrow();
  });
});

describe("MethodologyFindingSchema", () => {
  const validMethodologyFinding = {
    id: "METH-001",
    sectionIds: ["sec-3.1"],
    sectionTitles: ["Methodology"],
    description: "No power analysis",
    severity: "major",
    confidence: "high",
    quote: "We surveyed 45 participants",
    recommendation: "Add power analysis",
    type: "methodology",
    issueCategory: "statistical",
  };

  it("parses valid methodology finding", () => {
    const result = MethodologyFindingSchema.parse(validMethodologyFinding);
    expect(result.type).toBe("methodology");
    expect(result.issueCategory).toBe("statistical");
  });

  it("rejects type: literature", () => {
    expect(() =>
      MethodologyFindingSchema.parse({
        ...validMethodologyFinding,
        type: "literature",
      })
    ).toThrow();
  });

  it("rejects invalid issueCategory", () => {
    expect(() =>
      MethodologyFindingSchema.parse({
        ...validMethodologyFinding,
        issueCategory: "invalid_category",
      })
    ).toThrow();
  });
});

describe("LiteratureFindingSchema", () => {
  const validLiteratureFinding = {
    id: "LIT-001",
    sectionIds: ["sec-2.1"],
    sectionTitles: ["Literature Review"],
    description: "Important paper not cited",
    severity: "minor",
    confidence: "medium",
    quote: null,
    recommendation: "Cite Smith et al. 2023",
    type: "literature",
    gapType: "uncited_important",
    relatedPublication: "10.1234/paper",
  };

  it("parses valid literature finding", () => {
    const result = LiteratureFindingSchema.parse(validLiteratureFinding);
    expect(result.type).toBe("literature");
    expect(result.gapType).toBe("uncited_important");
  });

  it("accepts relatedPublication as null", () => {
    const result = LiteratureFindingSchema.parse({
      ...validLiteratureFinding,
      relatedPublication: null,
    });
    expect(result.relatedPublication).toBeNull();
  });

  it("rejects invalid gapType", () => {
    expect(() =>
      LiteratureFindingSchema.parse({
        ...validLiteratureFinding,
        gapType: "invalid_gap",
      })
    ).toThrow();
  });
});

describe("LogicFindingSchema", () => {
  const validLogicFinding = {
    id: "LOGIC-001",
    sectionIds: ["sec-5.1"],
    sectionTitles: ["Discussion"],
    description: "Unsupported claim about causation",
    severity: "critical",
    confidence: "high",
    quote: "This proves that X causes Y",
    recommendation: "Qualify the claim",
    type: "logic",
    weaknessType: "unsupported_claim",
    claimText: "This proves that X causes Y",
  };

  it("parses valid logic finding", () => {
    const result = LogicFindingSchema.parse(validLogicFinding);
    expect(result.type).toBe("logic");
    expect(result.weaknessType).toBe("unsupported_claim");
    expect(result.claimText).toBe("This proves that X causes Y");
  });

  it("rejects invalid weaknessType", () => {
    expect(() =>
      LogicFindingSchema.parse({
        ...validLogicFinding,
        weaknessType: "invalid_weakness",
      })
    ).toThrow();
  });

  it("rejects missing claimText", () => {
    const { claimText: _, ...missingClaimText } = validLogicFinding;
    expect(() => LogicFindingSchema.parse(missingClaimText)).toThrow();
  });
});

describe("OverlapAnalysisSchema", () => {
  const validOverlap = {
    metadata: {
      analysisType: "overlap",
      thesisTitle: "My Thesis",
      opponentName: "Prof. Smith",
      analyzedAt: "2026-01-01",
      sectionsCovered: 10,
      totalFindings: 3,
    },
    themeChapterMatrix: [],
    highRiskAreas: [],
    summary: "The opponent's research overlaps in three key areas.",
  };

  it("parses valid overlap analysis", () => {
    const result = OverlapAnalysisSchema.parse(validOverlap);
    expect(result.summary).toBe(
      "The opponent's research overlaps in three key areas."
    );
  });

  it("accepts empty themeChapterMatrix array", () => {
    const result = OverlapAnalysisSchema.parse(validOverlap);
    expect(result.themeChapterMatrix).toEqual([]);
  });

  it("rejects missing summary", () => {
    const { summary: _, ...missingSummary } = validOverlap;
    expect(() => OverlapAnalysisSchema.parse(missingSummary)).toThrow();
  });
});

describe("ThemeChapterIntersectionSchema", () => {
  const validIntersection = {
    theme: {
      name: "Machine Learning",
      description: "Research on ML algorithms",
    },
    chapters: [
      {
        sectionId: "sec-3.1",
        sectionTitle: "Methodology",
        overlapStrength: "strong",
        overlapDescription: "Both use transformer architectures",
      },
    ],
  };

  it("parses valid intersection with theme and chapters", () => {
    const result = ThemeChapterIntersectionSchema.parse(validIntersection);
    expect(result.theme.name).toBe("Machine Learning");
    expect(result.chapters).toHaveLength(1);
    expect(result.chapters[0].overlapStrength).toBe("strong");
  });

  it("rejects invalid overlapStrength", () => {
    expect(() =>
      ThemeChapterIntersectionSchema.parse({
        ...validIntersection,
        chapters: [
          {
            sectionId: "sec-3.1",
            sectionTitle: "Methodology",
            overlapStrength: "very_strong",
            overlapDescription: "Both use transformer architectures",
          },
        ],
      })
    ).toThrow();
  });
});

describe("HighRiskAreaSchema", () => {
  const validHighRisk = {
    rank: 1,
    theme: "Machine Learning",
    sectionId: "sec-3.1",
    sectionTitle: "Methodology",
    riskLevel: "critical",
    reason: "Opponent is a leading expert in this exact method",
    opponentPapers: ["10.1234/ml-paper"],
  };

  it("parses valid high-risk area", () => {
    const result = HighRiskAreaSchema.parse(validHighRisk);
    expect(result.rank).toBe(1);
    expect(result.riskLevel).toBe("critical");
    expect(result.opponentPapers).toHaveLength(1);
  });

  it("rejects invalid riskLevel", () => {
    expect(() =>
      HighRiskAreaSchema.parse({
        ...validHighRisk,
        riskLevel: "low",
      })
    ).toThrow();
  });

  it("requires rank to be a number", () => {
    expect(() =>
      HighRiskAreaSchema.parse({
        ...validHighRisk,
        rank: "first",
      })
    ).toThrow();
  });
});
