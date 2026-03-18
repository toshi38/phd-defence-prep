import { describe, it, expect } from "vitest";
import {
  TopicSourceSchema,
  BaseTemplateSchema,
  DynamicTopicSchema,
  DynamicFindingSchema,
  DynamicAnalysisMetadataSchema,
  DynamicAnalysisSchema,
  TopicDetectionOutputSchema,
  GeneratedPromptMetadataSchema,
} from "./types.js";

describe("TopicSourceSchema", () => {
  it("validates known topic sources", () => {
    expect(TopicSourceSchema.parse("thesis_content")).toBe("thesis_content");
    expect(TopicSourceSchema.parse("methodology")).toBe("methodology");
    expect(TopicSourceSchema.parse("framework")).toBe("framework");
    expect(TopicSourceSchema.parse("domain_technique")).toBe("domain_technique");
  });

  it("rejects unknown source", () => {
    expect(() => TopicSourceSchema.parse("unknown")).toThrow();
  });
});

describe("BaseTemplateSchema", () => {
  it("validates known templates", () => {
    expect(BaseTemplateSchema.parse("methodology-deep-dive")).toBe("methodology-deep-dive");
    expect(BaseTemplateSchema.parse("theoretical-framework")).toBe("theoretical-framework");
    expect(BaseTemplateSchema.parse("interdisciplinary")).toBe("interdisciplinary");
  });

  it("rejects unknown template", () => {
    expect(() => BaseTemplateSchema.parse("other")).toThrow();
  });
});

describe("DynamicTopicSchema", () => {
  const validTopic = {
    id: "topic-bayesian-mcmc",
    name: "Bayesian MCMC Sampling",
    description: "Advanced Bayesian inference using MCMC methods",
    relevantSectionIds: ["sec-3.1", "sec-3.2"],
    detectedFrom: "methodology" as const,
    baseTemplate: "methodology-deep-dive" as const,
    opponentRelevance: "Opponent has published extensively on Bayesian methods",
    keywords: ["bayesian", "mcmc", "posterior"],
  };

  it("validates a complete topic object", () => {
    const result = DynamicTopicSchema.parse(validTopic);
    expect(result.id).toBe("topic-bayesian-mcmc");
    expect(result.name).toBe("Bayesian MCMC Sampling");
    expect(result.relevantSectionIds).toEqual(["sec-3.1", "sec-3.2"]);
    expect(result.detectedFrom).toBe("methodology");
    expect(result.baseTemplate).toBe("methodology-deep-dive");
    expect(result.keywords).toEqual(["bayesian", "mcmc", "posterior"]);
  });

  it("rejects topic with empty name", () => {
    expect(() =>
      DynamicTopicSchema.parse({ ...validTopic, name: "" })
    ).toThrow();
  });

  it("rejects topic with missing relevantSectionIds", () => {
    const { relevantSectionIds: _, ...missing } = validTopic;
    expect(() => DynamicTopicSchema.parse(missing)).toThrow();
  });
});

describe("DynamicFindingSchema", () => {
  const validFinding = {
    id: "DYNA-001",
    sectionIds: ["sec-3.1"],
    sectionTitles: ["Research Design"],
    description: "MCMC convergence not verified",
    severity: "major" as const,
    confidence: "high" as const,
    quote: "We ran the MCMC sampler for 1000 iterations",
    recommendation: "Report Gelman-Rubin R-hat diagnostics",
    type: "dynamic" as const,
    topicId: "topic-bayesian-mcmc",
    topicName: "Bayesian MCMC Sampling",
    specialistArea: "convergence-diagnostics",
  };

  it("extends BaseFinding with dynamic-specific fields", () => {
    const result = DynamicFindingSchema.parse(validFinding);
    expect(result.type).toBe("dynamic");
    expect(result.topicId).toBe("topic-bayesian-mcmc");
    expect(result.topicName).toBe("Bayesian MCMC Sampling");
    expect(result.specialistArea).toBe("convergence-diagnostics");
  });

  it("rejects finding where type is not dynamic", () => {
    expect(() =>
      DynamicFindingSchema.parse({ ...validFinding, type: "methodology" })
    ).toThrow();
  });
});

describe("DynamicAnalysisMetadataSchema", () => {
  const validMetadata = {
    analysisType: "dynamic" as const,
    thesisTitle: "Test Thesis",
    opponentName: "Prof. Smith",
    analyzedAt: "2026-03-18T12:00:00Z",
    sectionsCovered: 3,
    totalFindings: 2,
    topicId: "topic-bayesian-mcmc",
    topicName: "Bayesian MCMC Sampling",
    generatedFrom: "methodology-deep-dive" as const,
  };

  it("extends AnalysisMetadata with dynamic-specific fields", () => {
    const result = DynamicAnalysisMetadataSchema.parse(validMetadata);
    expect(result.analysisType).toBe("dynamic");
    expect(result.topicId).toBe("topic-bayesian-mcmc");
    expect(result.topicName).toBe("Bayesian MCMC Sampling");
    expect(result.generatedFrom).toBe("methodology-deep-dive");
  });

  it("rejects analysisType that is not dynamic", () => {
    expect(() =>
      DynamicAnalysisMetadataSchema.parse({
        ...validMetadata,
        analysisType: "methodology",
      })
    ).toThrow();
  });
});

describe("DynamicAnalysisSchema", () => {
  it("validates complete analysis with metadata and findings", () => {
    const analysis = {
      metadata: {
        analysisType: "dynamic",
        thesisTitle: "Test Thesis",
        opponentName: "Prof. Smith",
        analyzedAt: "2026-03-18T12:00:00Z",
        sectionsCovered: 3,
        totalFindings: 1,
        topicId: "topic-bayesian-mcmc",
        topicName: "Bayesian MCMC Sampling",
        generatedFrom: "methodology-deep-dive",
      },
      findings: [
        {
          id: "DYNA-001",
          sectionIds: ["sec-3.1"],
          sectionTitles: ["Research Design"],
          description: "No convergence diagnostics",
          severity: "major",
          confidence: "high",
          quote: null,
          recommendation: "Add R-hat diagnostics",
          type: "dynamic",
          topicId: "topic-bayesian-mcmc",
          topicName: "Bayesian MCMC Sampling",
          specialistArea: "convergence-diagnostics",
        },
      ],
    };
    const result = DynamicAnalysisSchema.parse(analysis);
    expect(result.metadata.topicId).toBe("topic-bayesian-mcmc");
    expect(result.findings).toHaveLength(1);
  });
});

describe("TopicDetectionOutputSchema", () => {
  it("validates detection output with topics array", () => {
    const output = {
      thesisTitle: "Test Thesis",
      detectedAt: "2026-03-18T12:00:00Z",
      totalTopicsDetected: 1,
      topics: [
        {
          id: "topic-bayesian-mcmc",
          name: "Bayesian MCMC Sampling",
          description: "Advanced Bayesian inference",
          relevantSectionIds: ["sec-3.1"],
          detectedFrom: "methodology",
          baseTemplate: "methodology-deep-dive",
          opponentRelevance: "Expert in Bayesian methods",
          keywords: ["bayesian", "mcmc"],
        },
      ],
    };
    const result = TopicDetectionOutputSchema.parse(output);
    expect(result.thesisTitle).toBe("Test Thesis");
    expect(result.totalTopicsDetected).toBe(1);
    expect(result.topics).toHaveLength(1);
  });
});

describe("GeneratedPromptMetadataSchema", () => {
  it("validates prompt metadata", () => {
    const metadata = {
      topicId: "topic-bayesian-mcmc",
      topicName: "Bayesian MCMC Sampling",
      baseTemplate: "methodology-deep-dive",
      generatedAt: "2026-03-18T12:00:00Z",
      promptPath: "generated-agents/bayesian-mcmc.md",
      relevantSectionIds: ["sec-3.1", "sec-3.2"],
    };
    const result = GeneratedPromptMetadataSchema.parse(metadata);
    expect(result.topicId).toBe("topic-bayesian-mcmc");
    expect(result.baseTemplate).toBe("methodology-deep-dive");
    expect(result.promptPath).toBe("generated-agents/bayesian-mcmc.md");
  });
});
