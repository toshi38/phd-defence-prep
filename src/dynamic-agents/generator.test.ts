import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { generatePrompt } from "./generator.js";
import type { DynamicTopic } from "./types.js";

describe("generatePrompt", () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "generator-test-"));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tmpDirs.length = 0;
  });

  const testTopic: DynamicTopic = {
    id: "topic-bayesian-mcmc",
    name: "Bayesian MCMC Sampling",
    description: "Advanced Bayesian inference using MCMC methods",
    relevantSectionIds: ["sec-3.1", "sec-3.2"],
    detectedFrom: "methodology",
    baseTemplate: "methodology-deep-dive",
    opponentRelevance: "Opponent has published extensively on Bayesian methods",
    keywords: ["bayesian", "mcmc", "posterior"],
  };

  function createTestTemplate(dir: string): string {
    mkdirSync(dir, { recursive: true });
    const templateContent = [
      "---",
      "name: {AGENT_SLUG}",
      "description: Agent for {TOPIC_NAME}",
      "---",
      "",
      "# {AGENT_NAME}",
      "",
      "Specialist for {TOPIC_NAME}: {TOPIC_DESCRIPTION}",
      "",
      "- Thesis: {THESIS_TITLE}",
      "- Opponent: {OPPONENT_NAME}",
      "- Sections: {RELEVANT_SECTIONS}",
      "- Relevance: {OPPONENT_RELEVANCE}",
      "- Keywords: {TOPIC_KEYWORDS}",
      "- Topic ID: {TOPIC_ID}",
    ].join("\n");
    writeFileSync(join(dir, "methodology-deep-dive.md"), templateContent, "utf-8");
    return dir;
  }

  it("replaces all template placeholders with topic-specific values", () => {
    const dir = makeTmpDir();
    const templateDir = createTestTemplate(join(dir, "templates"));

    const { prompt } = generatePrompt(
      testTopic,
      "My PhD Thesis",
      "Prof. Smith",
      templateDir
    );

    expect(prompt).toContain("Bayesian MCMC Sampling Specialist");
    expect(prompt).toContain("bayesian-mcmc");
    expect(prompt).toContain("Bayesian MCMC Sampling");
    expect(prompt).toContain("Advanced Bayesian inference using MCMC methods");
    expect(prompt).toContain("sec-3.1, sec-3.2");
    expect(prompt).toContain("Opponent has published extensively on Bayesian methods");
    expect(prompt).toContain("My PhD Thesis");
    expect(prompt).toContain("Prof. Smith");
    expect(prompt).toContain("bayesian, mcmc, posterior");
    expect(prompt).toContain("topic-bayesian-mcmc");

    // No raw placeholders remain
    expect(prompt).not.toContain("{AGENT_NAME}");
    expect(prompt).not.toContain("{AGENT_SLUG}");
    expect(prompt).not.toContain("{TOPIC_NAME}");
    expect(prompt).not.toContain("{TOPIC_DESCRIPTION}");
    expect(prompt).not.toContain("{RELEVANT_SECTIONS}");
    expect(prompt).not.toContain("{OPPONENT_RELEVANCE}");
    expect(prompt).not.toContain("{THESIS_TITLE}");
    expect(prompt).not.toContain("{OPPONENT_NAME}");
    expect(prompt).not.toContain("{TOPIC_KEYWORDS}");
    expect(prompt).not.toContain("{TOPIC_ID}");
  });

  it("returns GeneratedPromptMetadata with correct fields", () => {
    const dir = makeTmpDir();
    const templateDir = createTestTemplate(join(dir, "templates"));

    const { metadata } = generatePrompt(
      testTopic,
      "My PhD Thesis",
      "Prof. Smith",
      templateDir
    );

    expect(metadata.topicId).toBe("topic-bayesian-mcmc");
    expect(metadata.topicName).toBe("Bayesian MCMC Sampling");
    expect(metadata.baseTemplate).toBe("methodology-deep-dive");
    expect(metadata.generatedAt).toBeTruthy();
    expect(metadata.promptPath).toBe("generated-agents/bayesian-mcmc.md");
    expect(metadata.relevantSectionIds).toEqual(["sec-3.1", "sec-3.2"]);
  });

  it("produces prompt containing the topic name in the heading", () => {
    const dir = makeTmpDir();
    const templateDir = createTestTemplate(join(dir, "templates"));

    const { prompt } = generatePrompt(
      testTopic,
      "My PhD Thesis",
      "Prof. Smith",
      templateDir
    );

    expect(prompt).toContain("# Bayesian MCMC Sampling Specialist");
  });

  it("produces prompt with YAML frontmatter containing the slug", () => {
    const dir = makeTmpDir();
    const templateDir = createTestTemplate(join(dir, "templates"));

    const { prompt } = generatePrompt(
      testTopic,
      "My PhD Thesis",
      "Prof. Smith",
      templateDir
    );

    expect(prompt).toContain("name: bayesian-mcmc");
  });
});
