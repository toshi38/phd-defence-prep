import { describe, it, expect, vi, beforeEach } from "vitest";
import type { MethodologyAnalysis } from "./methodology.js";
import type { LiteratureAnalysis } from "./literature.js";
import type { LogicAnalysis } from "./logic.js";
import type { OverlapAnalysis } from "./overlap.js";
import * as fs from "fs";

vi.mock("fs", () => ({
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
}));

import {
  writeAnalysis,
  formatMethodologyMarkdown,
  formatLiteratureMarkdown,
  formatLogicMarkdown,
  formatOverlapMarkdown,
} from "./writer.js";

function makeMethodologyAnalysis(
  overrides?: Partial<MethodologyAnalysis>
): MethodologyAnalysis {
  return {
    metadata: {
      analysisType: "methodology",
      thesisTitle: "Test Thesis",
      opponentName: "Prof. Smith",
      analyzedAt: "2026-03-16T12:00:00Z",
      sectionsCovered: 8,
      totalFindings: 2,
    },
    findings: [
      {
        id: "METH-001",
        sectionIds: ["sec-3.1"],
        sectionTitles: ["Research Design"],
        description: "No power analysis performed for sample size justification",
        severity: "major",
        confidence: "high",
        quote: "We recruited 45 participants from the campus",
        recommendation: "Add post-hoc power analysis or justify sample size",
        type: "methodology",
        issueCategory: "statistical",
      },
      {
        id: "METH-002",
        sectionIds: ["sec-3.2"],
        sectionTitles: ["Data Collection"],
        description: "Convenience sampling without bias discussion",
        severity: "minor",
        confidence: "medium",
        quote: null,
        recommendation: "Discuss potential selection bias",
        type: "methodology",
        issueCategory: "sampling",
      },
    ],
    ...overrides,
  };
}

function makeLiteratureAnalysis(
  overrides?: Partial<LiteratureAnalysis>
): LiteratureAnalysis {
  return {
    metadata: {
      analysisType: "literature",
      thesisTitle: "Test Thesis",
      opponentName: "Prof. Smith",
      analyzedAt: "2026-03-16T12:00:00Z",
      sectionsCovered: 5,
      totalFindings: 1,
    },
    findings: [
      {
        id: "LIT-001",
        sectionIds: ["sec-2.1"],
        sectionTitles: ["Literature Review"],
        description: "Key opponent paper on transformer architectures not cited",
        severity: "major",
        confidence: "high",
        quote: null,
        recommendation: "Cite and discuss Smith (2023) in literature review",
        type: "literature",
        gapType: "missing_opponent_citation",
        relatedPublication: "10.1234/transformers-2023",
      },
    ],
    ...overrides,
  };
}

function makeLogicAnalysis(
  overrides?: Partial<LogicAnalysis>
): LogicAnalysis {
  return {
    metadata: {
      analysisType: "logic",
      thesisTitle: "Test Thesis",
      opponentName: "Prof. Smith",
      analyzedAt: "2026-03-16T12:00:00Z",
      sectionsCovered: 6,
      totalFindings: 1,
    },
    findings: [
      {
        id: "LOGIC-001",
        sectionIds: ["sec-5.1"],
        sectionTitles: ["Discussion"],
        description: "Causal claim not supported by correlational design",
        severity: "critical",
        confidence: "high",
        quote: "These results prove that X causes Y",
        recommendation: "Qualify the claim to reflect correlational evidence",
        type: "logic",
        weaknessType: "unsupported_claim",
        claimText: "These results prove that X causes Y",
      },
    ],
    ...overrides,
  };
}

function makeOverlapAnalysis(
  overrides?: Partial<OverlapAnalysis>
): OverlapAnalysis {
  return {
    metadata: {
      analysisType: "overlap",
      thesisTitle: "Test Thesis",
      opponentName: "Prof. Smith",
      analyzedAt: "2026-03-16T12:00:00Z",
      sectionsCovered: 10,
      totalFindings: 2,
    },
    themeChapterMatrix: [
      {
        theme: {
          name: "Machine Learning",
          description: "Research on ML algorithms and applications",
        },
        chapters: [
          {
            sectionId: "sec-3.1",
            sectionTitle: "Methodology",
            overlapStrength: "strong",
            overlapDescription: "Both use transformer-based approaches",
          },
          {
            sectionId: "sec-4.1",
            sectionTitle: "Results",
            overlapStrength: "weak",
            overlapDescription: "Similar evaluation metrics",
          },
        ],
      },
    ],
    highRiskAreas: [
      {
        rank: 1,
        theme: "Machine Learning",
        sectionId: "sec-3.1",
        sectionTitle: "Methodology",
        riskLevel: "critical",
        reason: "Opponent is a leading expert in this exact method",
        opponentPapers: ["10.1234/ml-paper"],
      },
    ],
    summary: "The opponent's ML research overlaps strongly with the thesis methodology.",
    ...overrides,
  };
}

describe("formatMethodologyMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("# Methodology Analysis");
  });

  it("contains metadata information", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("Test Thesis");
    expect(md).toContain("Prof. Smith");
  });

  it("contains finding IDs with METH- prefix", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("METH-001");
    expect(md).toContain("METH-002");
  });

  it("contains severity information", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("major");
  });

  it("contains blockquote for quote", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("> We recruited 45 participants from the campus");
  });

  it("contains recommendation", () => {
    const md = formatMethodologyMarkdown(makeMethodologyAnalysis());
    expect(md).toContain("Add post-hoc power analysis or justify sample size");
  });
});

describe("formatLiteratureMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatLiteratureMarkdown(makeLiteratureAnalysis());
    expect(md).toContain("# Literature Gap Analysis");
  });

  it("contains gapType labels", () => {
    const md = formatLiteratureMarkdown(makeLiteratureAnalysis());
    expect(md).toContain("missing_opponent_citation");
  });

  it("contains relatedPublication", () => {
    const md = formatLiteratureMarkdown(makeLiteratureAnalysis());
    expect(md).toContain("10.1234/transformers-2023");
  });
});

describe("formatLogicMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatLogicMarkdown(makeLogicAnalysis());
    expect(md).toContain("# Logical Weakness Analysis");
  });

  it("contains claimText", () => {
    const md = formatLogicMarkdown(makeLogicAnalysis());
    expect(md).toContain("These results prove that X causes Y");
  });

  it("contains weaknessType", () => {
    const md = formatLogicMarkdown(makeLogicAnalysis());
    expect(md).toContain("unsupported_claim");
  });
});

describe("formatOverlapMarkdown", () => {
  it("contains H1 title", () => {
    const md = formatOverlapMarkdown(makeOverlapAnalysis());
    expect(md).toContain("# Opponent-Thesis Overlap Analysis");
  });

  it("contains theme names", () => {
    const md = formatOverlapMarkdown(makeOverlapAnalysis());
    expect(md).toContain("Machine Learning");
  });

  it("contains overlapStrength ratings", () => {
    const md = formatOverlapMarkdown(makeOverlapAnalysis());
    expect(md).toContain("strong");
  });

  it("contains high-risk area rankings", () => {
    const md = formatOverlapMarkdown(makeOverlapAnalysis());
    expect(md).toContain("1.");
    expect(md).toContain("critical");
  });
});

describe("writeAnalysis", () => {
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
        analyses: {
          methodology: "pending",
          literature: "pending",
          logic: "pending",
          overlap: "pending",
        },
        last_updated: "2026-01-01T00:00:00Z",
      })
    );
  });

  it("creates correct directory path", () => {
    writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    expect(mockMkdirSync).toHaveBeenCalledWith(
      expect.stringContaining("analysis/methodology"),
      { recursive: true }
    );
  });

  it("writes .json file with formatted JSON", () => {
    writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    const jsonCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("methodology-analysis.json")
    );
    expect(jsonCall).toBeDefined();
    const content = jsonCall![1] as string;
    expect(content.endsWith("\n")).toBe(true);
    const parsed = JSON.parse(content);
    expect(parsed.metadata.analysisType).toBe("methodology");
  });

  it("writes .md file with markdown output", () => {
    writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    const mdCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("methodology-analysis.md")
    );
    expect(mdCall).toBeDefined();
    expect(mdCall![1]).toContain("# Methodology Analysis");
  });

  it("calls readFileSync for status.json", () => {
    writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    expect(mockReadFileSync).toHaveBeenCalledWith(
      expect.stringContaining("status.json"),
      "utf-8"
    );
  });

  it("returns success with correct paths", () => {
    const result = writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.paths.json).toContain("methodology-analysis.json");
      expect(result.paths.markdown).toContain("methodology-analysis.md");
      expect(result.paths.directory).toContain("analysis/methodology");
    }
  });

  it("returns error when mkdirSync throws", () => {
    mockMkdirSync.mockImplementation(() => {
      throw new Error("Permission denied");
    });

    const result = writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Permission denied");
    }
  });

  it("updates status.json with analyses.{type} set to complete", () => {
    writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    const statusWriteCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("status.json")
    );
    expect(statusWriteCall).toBeDefined();
    const statusContent = JSON.parse(statusWriteCall![1] as string);
    expect(statusContent.analyses.methodology).toBe("complete");
  });

  it("succeeds even when status.json read fails (non-fatal)", () => {
    mockReadFileSync.mockImplementation(() => {
      throw new Error("File not found");
    });

    const result = writeAnalysis(
      makeMethodologyAnalysis(),
      "methodology",
      "/project",
      formatMethodologyMarkdown
    );

    expect(result.success).toBe(true);
  });
});
