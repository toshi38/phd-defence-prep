/**
 * Analysis output writer for dual JSON + markdown output.
 * Follows the opponent/writer.ts pattern: JSON canonical for downstream agents,
 * markdown for human review. Updates status.json on completion.
 */

import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type { AnalysisMetadata } from "./types.js";
import type { MethodologyAnalysis, MethodologyFinding } from "./methodology.js";
import type { LiteratureAnalysis, LiteratureFinding } from "./literature.js";
import type { LogicAnalysis, LogicFinding } from "./logic.js";
import type { OverlapAnalysis } from "./overlap.js";

export type AnalysisOutput =
  | MethodologyAnalysis
  | LiteratureAnalysis
  | LogicAnalysis
  | OverlapAnalysis;

export type AnalysisType = "methodology" | "literature" | "logic" | "overlap";

/**
 * Write analysis output (JSON + markdown) to .defence/analysis/{type}/.
 * Updates status.json analyses.{type} to "complete".
 *
 * Follows the dual-output pattern from opponent/writer.ts:
 * - JSON canonical for downstream agents
 * - Markdown for human review
 */
export function writeAnalysis(
  analysis: AnalysisOutput,
  analysisType: AnalysisType,
  basePath: string,
  formatMarkdown: (analysis: AnalysisOutput) => string
):
  | { success: true; paths: { json: string; markdown: string; directory: string } }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, "analysis", analysisType);
    const jsonPath = join(directory, `${analysisType}-analysis.json`);
    const markdownPath = join(directory, `${analysisType}-analysis.md`);

    mkdirSync(directory, { recursive: true });

    // Write JSON (canonical)
    writeFileSync(jsonPath, JSON.stringify(analysis, null, 2) + "\n", "utf-8");

    // Write markdown (human-readable)
    const markdown = formatMarkdown(analysis);
    writeFileSync(markdownPath, markdown, "utf-8");

    // Update status.json (non-fatal if it fails)
    updateAnalysisStatus(basePath, analysisType);

    return { success: true, paths: { json: jsonPath, markdown: markdownPath, directory } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Update .defence/status.json analyses.{type} to "complete".
 * Failure is non-fatal -- should not block analysis output.
 */
function updateAnalysisStatus(basePath: string, analysisType: AnalysisType): void {
  const statusPath = join(basePath, DEFENCE_DIR, "status.json");
  try {
    const raw = readFileSync(statusPath, "utf-8");
    const status = JSON.parse(raw);
    status.analyses[analysisType] = "complete";
    status.last_updated = new Date().toISOString();
    writeFileSync(statusPath, JSON.stringify(status, null, 2) + "\n", "utf-8");
  } catch {
    // Status update failure should not block analysis output
  }
}

// ---------------------------------------------------------------------------
// Markdown formatters
// ---------------------------------------------------------------------------

/**
 * Format metadata block common to all analysis markdown outputs.
 */
function formatMetadataBlock(lines: string[], metadata: AnalysisMetadata): void {
  lines.push("");
  lines.push(`| Field | Value |`);
  lines.push(`|-------|-------|`);
  lines.push(`| Thesis | ${metadata.thesisTitle} |`);
  lines.push(`| Opponent | ${metadata.opponentName} |`);
  lines.push(`| Date | ${metadata.analyzedAt} |`);
  lines.push(`| Sections covered | ${metadata.sectionsCovered} |`);
  lines.push(`| Total findings | ${metadata.totalFindings} |`);
  lines.push("");
}

/**
 * Format a methodology analysis as markdown.
 */
export function formatMethodologyMarkdown(analysis: AnalysisOutput): string {
  const meth = analysis as MethodologyAnalysis;
  const lines: string[] = [];

  lines.push("# Methodology Analysis");
  formatMetadataBlock(lines, meth.metadata);

  lines.push("## Findings");
  lines.push("");

  for (const finding of meth.findings) {
    formatMethodologyFinding(lines, finding);
  }

  return lines.join("\n");
}

function formatMethodologyFinding(lines: string[], finding: MethodologyFinding): void {
  lines.push(`### ${finding.id}: ${finding.description}`);
  lines.push("");
  lines.push(`**Severity:** ${finding.severity} | **Confidence:** ${finding.confidence} | **Category:** ${finding.issueCategory}`);
  lines.push("");
  lines.push(`**Sections:** ${finding.sectionTitles.join(", ")} (${finding.sectionIds.join(", ")})`);
  lines.push("");
  if (finding.quote) {
    lines.push(`> ${finding.quote}`);
    lines.push("");
  }
  lines.push(`**Recommendation:** ${finding.recommendation}`);
  lines.push("");
}

/**
 * Format a literature gap analysis as markdown.
 */
export function formatLiteratureMarkdown(analysis: AnalysisOutput): string {
  const lit = analysis as LiteratureAnalysis;
  const lines: string[] = [];

  lines.push("# Literature Gap Analysis");
  formatMetadataBlock(lines, lit.metadata);

  lines.push("## Findings");
  lines.push("");

  for (const finding of lit.findings) {
    formatLiteratureFinding(lines, finding);
  }

  return lines.join("\n");
}

function formatLiteratureFinding(lines: string[], finding: LiteratureFinding): void {
  lines.push(`### ${finding.id}: ${finding.description}`);
  lines.push("");
  lines.push(`**Severity:** ${finding.severity} | **Confidence:** ${finding.confidence} | **Gap type:** ${finding.gapType}`);
  lines.push("");
  lines.push(`**Sections:** ${finding.sectionTitles.join(", ")} (${finding.sectionIds.join(", ")})`);
  lines.push("");
  if (finding.relatedPublication) {
    lines.push(`**Related publication:** ${finding.relatedPublication}`);
    lines.push("");
  }
  if (finding.quote) {
    lines.push(`> ${finding.quote}`);
    lines.push("");
  }
  lines.push(`**Recommendation:** ${finding.recommendation}`);
  lines.push("");
}

/**
 * Format a logical weakness analysis as markdown.
 */
export function formatLogicMarkdown(analysis: AnalysisOutput): string {
  const logic = analysis as LogicAnalysis;
  const lines: string[] = [];

  lines.push("# Logical Weakness Analysis");
  formatMetadataBlock(lines, logic.metadata);

  lines.push("## Findings");
  lines.push("");

  for (const finding of logic.findings) {
    formatLogicFinding(lines, finding);
  }

  return lines.join("\n");
}

function formatLogicFinding(lines: string[], finding: LogicFinding): void {
  lines.push(`### ${finding.id}: ${finding.description}`);
  lines.push("");
  lines.push(`**Severity:** ${finding.severity} | **Confidence:** ${finding.confidence} | **Weakness type:** ${finding.weaknessType}`);
  lines.push("");
  lines.push(`**Sections:** ${finding.sectionTitles.join(", ")} (${finding.sectionIds.join(", ")})`);
  lines.push("");
  lines.push(`**Claim:** > ${finding.claimText}`);
  lines.push("");
  if (finding.quote) {
    lines.push(`> ${finding.quote}`);
    lines.push("");
  }
  lines.push(`**Recommendation:** ${finding.recommendation}`);
  lines.push("");
}

/**
 * Format an opponent-thesis overlap analysis as markdown.
 */
export function formatOverlapMarkdown(analysis: AnalysisOutput): string {
  const overlap = analysis as OverlapAnalysis;
  const lines: string[] = [];

  lines.push("# Opponent-Thesis Overlap Analysis");
  formatMetadataBlock(lines, overlap.metadata);

  lines.push(overlap.summary);
  lines.push("");

  // Theme-Chapter Matrix
  lines.push("## Theme-Chapter Matrix");
  lines.push("");

  for (const intersection of overlap.themeChapterMatrix) {
    lines.push(`### ${intersection.theme.name}`);
    lines.push("");
    lines.push(intersection.theme.description);
    lines.push("");

    for (const chapter of intersection.chapters) {
      lines.push(`- **${chapter.sectionTitle}** (${chapter.sectionId}): **${chapter.overlapStrength}** -- ${chapter.overlapDescription}`);
    }
    lines.push("");
  }

  // High-Risk Areas
  lines.push("## High-Risk Areas");
  lines.push("");

  for (const area of overlap.highRiskAreas) {
    lines.push(`${area.rank}. **${area.theme}** -- ${area.sectionTitle} (${area.sectionId})`);
    lines.push(`   Risk level: **${area.riskLevel}**`);
    lines.push(`   ${area.reason}`);
    if (area.opponentPapers.length > 0) {
      lines.push(`   Papers: ${area.opponentPapers.join(", ")}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
