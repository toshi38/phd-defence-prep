/**
 * Question prediction output writer for dual-document output.
 * Produces two document pairs: questions (with preparation guidance, NO answers)
 * and responses (model answers, spoiler document).
 * Updates status.json questions_generated on completion.
 */

import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type {
  QuestionPredictionOutput,
  SuggestedResponsesOutput,
  PredictedQuestion,
  Likelihood,
} from "./types.js";

/**
 * Write question prediction output: four files total.
 * - predicted-questions.json + .md (questions with prep guidance, NO answers)
 * - suggested-responses.json + .md (model answers, spoiler document)
 * Updates status.json questions_generated to true.
 */
export function writeQuestionPrediction(
  questions: QuestionPredictionOutput,
  responses: SuggestedResponsesOutput,
  basePath: string,
  formatQuestionsMd: (output: QuestionPredictionOutput) => string,
  formatResponsesMd: (output: SuggestedResponsesOutput) => string,
):
  | { success: true; paths: { questionsJson: string; questionsMd: string; responsesJson: string; responsesMd: string; directory: string } }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, "analysis", "questions");
    mkdirSync(directory, { recursive: true });

    const questionsJsonPath = join(directory, "predicted-questions.json");
    const questionsMdPath = join(directory, "predicted-questions.md");
    const responsesJsonPath = join(directory, "suggested-responses.json");
    const responsesMdPath = join(directory, "suggested-responses.md");

    // Write questions (NO response content)
    writeFileSync(questionsJsonPath, JSON.stringify(questions, null, 2) + "\n", "utf-8");
    writeFileSync(questionsMdPath, formatQuestionsMd(questions), "utf-8");

    // Write responses (separate spoiler document)
    writeFileSync(responsesJsonPath, JSON.stringify(responses, null, 2) + "\n", "utf-8");
    writeFileSync(responsesMdPath, formatResponsesMd(responses), "utf-8");

    // Update status.json (non-fatal)
    updateQuestionStatus(basePath);

    return {
      success: true,
      paths: {
        questionsJson: questionsJsonPath,
        questionsMd: questionsMdPath,
        responsesJson: responsesJsonPath,
        responsesMd: responsesMdPath,
        directory,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Update .defence/status.json questions_generated to true.
 * Failure is non-fatal -- should not block question output.
 */
function updateQuestionStatus(basePath: string): void {
  const statusPath = join(basePath, DEFENCE_DIR, "status.json");
  try {
    const raw = readFileSync(statusPath, "utf-8");
    const status = JSON.parse(raw);
    status.questions_generated = true;
    status.last_updated = new Date().toISOString();
    writeFileSync(statusPath, JSON.stringify(status, null, 2) + "\n", "utf-8");
  } catch {
    // Non-fatal: should not block question output
  }
}

// ---------------------------------------------------------------------------
// Markdown formatters
// ---------------------------------------------------------------------------

/**
 * Format questions as markdown with preparation guidance but NO model answers.
 */
export function formatQuestionsMarkdown(output: QuestionPredictionOutput): string {
  const lines: string[] = [];

  lines.push("# Predicted Defence Questions");
  lines.push("");
  lines.push(`**Thesis:** ${output.metadata.thesisTitle}`);
  lines.push(`**Opponent:** ${output.metadata.opponentName}`);
  lines.push(`**Generated:** ${output.metadata.generatedAt}`);
  lines.push(`**Total questions:** ${output.metadata.totalQuestions}`);
  lines.push("");

  // Category breakdown
  lines.push("## Summary");
  lines.push("");
  lines.push("| Category | Count |");
  lines.push("|----------|-------|");
  for (const [category, count] of Object.entries(output.metadata.categoryBreakdown)) {
    lines.push(`| ${category} | ${count} |`);
  }
  lines.push("");

  // Group by likelihood, then render
  const byLikelihood = groupByLikelihood(output.questions);

  for (const [likelihood, questions] of byLikelihood) {
    lines.push(`## ${formatLikelihoodHeading(likelihood)}`);
    lines.push("");

    for (const q of questions) {
      lines.push(`### ${q.id}: ${q.question}`);
      lines.push("");
      lines.push(`**Category:** ${q.category} | **Likelihood:** ${q.likelihood}`);
      lines.push(`**Why likely:** ${q.likelihoodRationale}`);
      lines.push("");
      lines.push(`**Thesis sections:** ${q.sourceSections.join(", ")}`);
      lines.push(`**Based on:** ${q.sourceFindings.join(", ")}`);
      lines.push(`**Opponent angle:** ${q.opponentAngle}`);
      lines.push("");

      // Preparation guidance (NOT the answer)
      lines.push("**Preparation guidance:**");
      lines.push("");
      lines.push("*Key points to cover:*");
      for (const point of q.preparationGuidance.keyPoints) {
        lines.push(`- ${point}`);
      }
      lines.push("");
      lines.push("*Evidence to reference:*");
      for (const evidence of q.preparationGuidance.evidenceToReference) {
        lines.push(`- ${evidence}`);
      }
      lines.push("");
      lines.push("*Traps to avoid:*");
      for (const trap of q.preparationGuidance.trapsToAvoid) {
        lines.push(`- ${trap}`);
      }
      lines.push("");
    }
  }

  lines.push("---");
  lines.push("*Suggested responses are available in `suggested-responses.md`. Try answering each question yourself first before consulting.*");
  lines.push("");

  return lines.join("\n");
}

/**
 * Format suggested responses as markdown (spoiler document).
 */
export function formatResponsesMarkdown(output: SuggestedResponsesOutput): string {
  const lines: string[] = [];

  lines.push("# Suggested Responses");
  lines.push("");
  lines.push(`> **${output.metadata.note}**`);
  lines.push("");
  lines.push(`**Thesis:** ${output.metadata.thesisTitle}`);
  lines.push(`**Opponent:** ${output.metadata.opponentName}`);
  lines.push(`**Generated:** ${output.metadata.generatedAt}`);
  lines.push("");

  for (const r of output.responses) {
    lines.push(`## ${r.questionId}`);
    lines.push("");
    lines.push(`**Suggested tone:** ${r.tone}`);
    lines.push("");
    lines.push(r.response);
    lines.push("");
    lines.push("**Key arguments:**");
    for (const arg of r.keyArguments) {
      lines.push(`- ${arg}`);
    }
    lines.push("");
    lines.push("**Supporting evidence:**");
    for (const evidence of r.supportingEvidence) {
      lines.push(`- ${evidence}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const LIKELIHOOD_ORDER: Likelihood[] = ["very_likely", "likely", "possible"];

/**
 * Group questions by likelihood, ordered very_likely -> likely -> possible.
 * Returns only groups that have at least one question.
 */
function groupByLikelihood(
  questions: PredictedQuestion[]
): Array<[Likelihood, PredictedQuestion[]]> {
  const groups = new Map<Likelihood, PredictedQuestion[]>();

  for (const likelihood of LIKELIHOOD_ORDER) {
    const matches = questions.filter((q) => q.likelihood === likelihood);
    if (matches.length > 0) {
      groups.set(likelihood, matches);
    }
  }

  return Array.from(groups.entries());
}

/**
 * Convert likelihood enum to human-readable heading.
 */
function formatLikelihoodHeading(likelihood: Likelihood): string {
  switch (likelihood) {
    case "very_likely":
      return "Very Likely Questions";
    case "likely":
      return "Likely Questions";
    case "possible":
      return "Possible Questions";
  }
}
