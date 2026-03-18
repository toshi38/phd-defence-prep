import { describe, it, expect, afterEach } from "vitest";
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  existsSync,
  readFileSync,
} from "fs";
import { join } from "path";
import { tmpdir } from "os";
import {
  writeTopicDetection,
  writeGeneratedPrompt,
  writeDynamicAnalysis,
  formatDynamicMarkdown,
} from "./writer.js";
import type {
  TopicDetectionOutput,
  GeneratedPromptMetadata,
  DynamicAnalysis,
} from "./types.js";

describe("writeTopicDetection", () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "writer-test-"));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tmpDirs.length = 0;
  });

  const sampleOutput: TopicDetectionOutput = {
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

  it("writes topics-detected.json to correct directory", () => {
    const base = makeTmpDir();
    const result = writeTopicDetection(base, sampleOutput);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(existsSync(result.path)).toBe(true);
      expect(result.path).toContain("analysis/dynamic/topics-detected.json");
    }
  });

  it("returns success: true with path on success", () => {
    const base = makeTmpDir();
    const result = writeTopicDetection(base, sampleOutput);

    expect(result.success).toBe(true);
    if (result.success) {
      const content = JSON.parse(readFileSync(result.path, "utf-8"));
      expect(content.thesisTitle).toBe("Test Thesis");
      expect(content.topics).toHaveLength(1);
    }
  });

  it("returns success: false with error on write failure", () => {
    // Use a path that cannot be created
    const result = writeTopicDetection("/dev/null/impossible", sampleOutput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBeTruthy();
    }
  });
});

describe("writeGeneratedPrompt", () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "writer-test-"));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tmpDirs.length = 0;
  });

  const sampleMetadata: GeneratedPromptMetadata = {
    topicId: "topic-bayesian-mcmc",
    topicName: "Bayesian MCMC Sampling",
    baseTemplate: "methodology-deep-dive",
    generatedAt: "2026-03-18T12:00:00Z",
    promptPath: "generated-agents/bayesian-mcmc.md",
    relevantSectionIds: ["sec-3.1"],
  };

  it("writes slug.md and slug.meta.json to generated-agents directory", () => {
    const base = makeTmpDir();
    const result = writeGeneratedPrompt(
      base,
      "bayesian-mcmc",
      "# Test Prompt\n\nContent here.",
      sampleMetadata
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(existsSync(result.paths.prompt)).toBe(true);
      expect(existsSync(result.paths.metadata)).toBe(true);
      expect(result.paths.prompt).toContain("generated-agents/bayesian-mcmc.md");
      expect(result.paths.metadata).toContain("generated-agents/bayesian-mcmc.meta.json");
    }
  });

  it("returns success: true with both file paths", () => {
    const base = makeTmpDir();
    const result = writeGeneratedPrompt(
      base,
      "bayesian-mcmc",
      "# Test Prompt",
      sampleMetadata
    );

    expect(result.success).toBe(true);
    if (result.success) {
      const promptContent = readFileSync(result.paths.prompt, "utf-8");
      expect(promptContent).toBe("# Test Prompt");

      const metaContent = JSON.parse(readFileSync(result.paths.metadata, "utf-8"));
      expect(metaContent.topicId).toBe("topic-bayesian-mcmc");
    }
  });
});

describe("writeDynamicAnalysis", () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "writer-test-"));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tmpDirs.length = 0;
  });

  const sampleAnalysis: DynamicAnalysis = {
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
        quote: "We ran the sampler for 1000 iterations",
        recommendation: "Add R-hat diagnostics",
        type: "dynamic",
        topicId: "topic-bayesian-mcmc",
        topicName: "Bayesian MCMC Sampling",
        specialistArea: "convergence-diagnostics",
      },
    ],
  };

  it("writes json and markdown to results/{topicSlug}/ directory", () => {
    const base = makeTmpDir();
    const result = writeDynamicAnalysis(
      base,
      "bayesian-mcmc",
      sampleAnalysis,
      formatDynamicMarkdown
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(existsSync(result.paths.json)).toBe(true);
      expect(existsSync(result.paths.markdown)).toBe(true);
      expect(result.paths.json).toContain("results/bayesian-mcmc/dynamic-analysis.json");
      expect(result.paths.markdown).toContain("results/bayesian-mcmc/dynamic-analysis.md");
    }
  });

  it("returns success: true with both file paths", () => {
    const base = makeTmpDir();
    const result = writeDynamicAnalysis(
      base,
      "bayesian-mcmc",
      sampleAnalysis,
      formatDynamicMarkdown
    );

    expect(result.success).toBe(true);
    if (result.success) {
      const jsonContent = JSON.parse(readFileSync(result.paths.json, "utf-8"));
      expect(jsonContent.metadata.topicId).toBe("topic-bayesian-mcmc");
      expect(jsonContent.findings).toHaveLength(1);
    }
  });
});

describe("formatDynamicMarkdown", () => {
  const sampleAnalysis: DynamicAnalysis = {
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
        quote: "We ran the sampler for 1000 iterations",
        recommendation: "Add R-hat diagnostics",
        type: "dynamic",
        topicId: "topic-bayesian-mcmc",
        topicName: "Bayesian MCMC Sampling",
        specialistArea: "convergence-diagnostics",
      },
    ],
  };

  it("produces markdown with topic name heading", () => {
    const md = formatDynamicMarkdown(sampleAnalysis);
    expect(md).toContain("# Bayesian MCMC Sampling -- Specialist Analysis");
  });

  it("produces markdown with metadata table", () => {
    const md = formatDynamicMarkdown(sampleAnalysis);
    expect(md).toContain("| Thesis | Test Thesis |");
    expect(md).toContain("| Opponent | Prof. Smith |");
    expect(md).toContain("| Topic | Bayesian MCMC Sampling |");
    expect(md).toContain("| Template | methodology-deep-dive |");
  });

  it("produces markdown with findings sections", () => {
    const md = formatDynamicMarkdown(sampleAnalysis);
    expect(md).toContain("## Findings");
    expect(md).toContain("### DYNA-001: No convergence diagnostics");
    expect(md).toContain("convergence-diagnostics");
    expect(md).toContain("> We ran the sampler for 1000 iterations");
    expect(md).toContain("Add R-hat diagnostics");
  });
});

describe("template placeholder verification", () => {
  const requiredPlaceholders = [
    "{AGENT_NAME}",
    "{AGENT_SLUG}",
    "{TOPIC_NAME}",
    "{TOPIC_DESCRIPTION}",
    "{RELEVANT_SECTIONS}",
    "{OPPONENT_RELEVANCE}",
    "{THESIS_TITLE}",
    "{OPPONENT_NAME}",
    "{TOPIC_KEYWORDS}",
    "{TOPIC_ID}",
  ];

  const templates = [
    "methodology-deep-dive",
    "theoretical-framework",
    "interdisciplinary",
  ];

  for (const template of templates) {
    it(`${template}.md contains all 10 placeholders`, () => {
      const templatePath = join(
        __dirname,
        "templates",
        `${template}.md`
      );
      const content = readFileSync(templatePath, "utf-8");

      for (const placeholder of requiredPlaceholders) {
        expect(
          content,
          `Template ${template}.md missing placeholder ${placeholder}`
        ).toContain(placeholder);
      }
    });
  }
});
