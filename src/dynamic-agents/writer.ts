/**
 * Output writer for dynamic agent results.
 * Handles topic detection output, generated prompts, and dynamic analysis results.
 * Follows the dual-output pattern from analysis/writer.ts.
 */

import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type {
  TopicDetectionOutput,
  GeneratedPromptMetadata,
  DynamicAnalysis,
  DynamicFinding,
} from "./types.js";

const DYNAMIC_DIR = "analysis/dynamic";

/**
 * Write topic detection output to .defence/analysis/dynamic/topics-detected.json.
 */
export function writeTopicDetection(
  basePath: string,
  output: TopicDetectionOutput
):
  | { success: true; path: string }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, DYNAMIC_DIR);
    mkdirSync(directory, { recursive: true });

    const filePath = join(directory, "topics-detected.json");
    writeFileSync(filePath, JSON.stringify(output, null, 2) + "\n", "utf-8");

    return { success: true, path: filePath };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Write a generated agent prompt and its metadata.
 * Output: .defence/analysis/dynamic/generated-agents/{slug}.md and {slug}.meta.json
 */
export function writeGeneratedPrompt(
  basePath: string,
  slug: string,
  promptContent: string,
  metadata: GeneratedPromptMetadata
):
  | { success: true; paths: { prompt: string; metadata: string } }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, DYNAMIC_DIR, "generated-agents");
    mkdirSync(directory, { recursive: true });

    const promptPath = join(directory, `${slug}.md`);
    const metadataPath = join(directory, `${slug}.meta.json`);

    writeFileSync(promptPath, promptContent, "utf-8");
    writeFileSync(metadataPath, JSON.stringify(metadata, null, 2) + "\n", "utf-8");

    return { success: true, paths: { prompt: promptPath, metadata: metadataPath } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Write dynamic analysis results (JSON + markdown).
 * Output: .defence/analysis/dynamic/results/{topicSlug}/dynamic-analysis.json and .md
 */
export function writeDynamicAnalysis(
  basePath: string,
  topicSlug: string,
  analysis: DynamicAnalysis,
  formatMarkdown: (analysis: DynamicAnalysis) => string
):
  | { success: true; paths: { json: string; markdown: string } }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, DYNAMIC_DIR, "results", topicSlug);
    mkdirSync(directory, { recursive: true });

    const jsonPath = join(directory, "dynamic-analysis.json");
    const markdownPath = join(directory, "dynamic-analysis.md");

    writeFileSync(jsonPath, JSON.stringify(analysis, null, 2) + "\n", "utf-8");

    const markdown = formatMarkdown(analysis);
    writeFileSync(markdownPath, markdown, "utf-8");

    return { success: true, paths: { json: jsonPath, markdown: markdownPath } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Format a dynamic analysis as human-readable markdown.
 * Follows the lines.push() pattern from analysis/writer.ts.
 */
export function formatDynamicMarkdown(analysis: DynamicAnalysis): string {
  const lines: string[] = [];

  lines.push(`# ${analysis.metadata.topicName} -- Specialist Analysis`);
  lines.push("");
  lines.push("| Field | Value |");
  lines.push("|-------|-------|");
  lines.push(`| Thesis | ${analysis.metadata.thesisTitle} |`);
  lines.push(`| Opponent | ${analysis.metadata.opponentName} |`);
  lines.push(`| Topic | ${analysis.metadata.topicName} |`);
  lines.push(`| Template | ${analysis.metadata.generatedFrom} |`);
  lines.push(`| Date | ${analysis.metadata.analyzedAt} |`);
  lines.push(`| Sections covered | ${analysis.metadata.sectionsCovered} |`);
  lines.push(`| Total findings | ${analysis.metadata.totalFindings} |`);
  lines.push("");

  lines.push("## Findings");
  lines.push("");

  for (const finding of analysis.findings) {
    formatDynamicFinding(lines, finding);
  }

  return lines.join("\n");
}

function formatDynamicFinding(lines: string[], finding: DynamicFinding): void {
  lines.push(`### ${finding.id}: ${finding.description}`);
  lines.push("");
  lines.push(
    `**Severity:** ${finding.severity} | **Confidence:** ${finding.confidence} | **Specialist area:** ${finding.specialistArea}`
  );
  lines.push("");
  lines.push(
    `**Sections:** ${finding.sectionTitles.join(", ")} (${finding.sectionIds.join(", ")})`
  );
  lines.push("");
  if (finding.quote) {
    lines.push(`> ${finding.quote}`);
    lines.push("");
  }
  lines.push(`**Recommendation:** ${finding.recommendation}`);
  lines.push("");
}
