# Phase 5: Question Prediction - Research

**Researched:** 2026-03-17
**Domain:** LLM-powered question prediction from thesis analysis findings and opponent profiles, structured preparation materials output, separate spoiler-free responses document
**Confidence:** HIGH

## Summary

Phase 5 synthesizes all upstream data -- thesis sections (Phase 2), opponent profiles (Phase 3), and analysis findings (Phase 4) -- into a prioritized list of predicted defence questions. Each question must be specific to the thesis content AND the opponent's expertise (not generic defence questions), categorized by type, and accompanied by preparation talking points. A separate "suggested responses" document provides model answers the candidate can consult when stuck without spoiling their initial self-preparation.

The implementation follows the established project pattern: a `src/questions/` TypeScript module defines output types (zod-validated), writer functions (dual JSON + markdown), and barrel exports. A single Claude Code subagent (`.claude/agents/question-predictor.md`) reads ALL upstream data, synthesizes questions, and writes structured output. Unlike Phase 4 where four independent agents ran in parallel, question prediction is inherently a synthesis task -- it must consider ALL analysis findings together to prioritize and avoid duplication. The agent produces two separate outputs: a questions/preparation document and a responses document, stored in `.defence/analysis/questions/`.

The key design challenge is the prioritization algorithm: questions must be ranked by likelihood based on overlap strength (from the overlap matrix) and weakness severity (from methodology/literature/logic findings). The LLM agent handles this synthesis, but the type system must capture the traceability links from each question back to its source findings and opponent publications.

**Primary recommendation:** Build a `src/questions/` module with PredictedQuestion and SuggestedResponse types, a dual-output writer (questions + responses as separate files), and one question-predictor subagent that reads all Phase 2-4 outputs to produce prioritized, traced questions with preparation materials.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| QUES-01 | System generates predicted questions specific to thesis content and opponent expertise (not generic) | Question type includes `sourceFindings[]` linking to specific METH-/LIT-/LOGIC-/OVERLAP- IDs and `opponentPublication` references; agent prompt enforces specificity with good/bad examples |
| QUES-02 | Each predicted question is categorized (methodology, literature, contribution, limitations, future work) | QuestionCategory enum with five categories; every PredictedQuestion has a `category` field |
| QUES-03 | Each predicted question includes preparation talking points (key points, evidence to reference, traps to avoid) | PreparationGuidance type with `keyPoints`, `evidenceToReference`, and `trapsToAvoid` arrays on every question |
| QUES-04 | Suggested responses in separate document (spoiler-free prep) | Writer produces two separate files: `predicted-questions.{json,md}` (no responses) and `suggested-responses.{json,md}` (with model answers); linked by question ID |
| QUES-05 | Questions prioritized by likelihood based on overlap strength and weakness severity | PredictedQuestion has `likelihood` enum and `likelihoodRationale`; prioritization logic combines overlap matrix highRiskAreas with finding severity |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | ^3.24.0 | Schema validation for question and response output types | Already in project; used for all validation |
| vitest | ^3.0.0 | Testing writer functions and type validation | Already in project |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | - | - | No new npm dependencies needed. Question prediction is an LLM synthesis task; TypeScript code handles types, validation, and output formatting |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Single synthesis agent | Multiple agents (one per question category) | Single agent is better because question prioritization requires comparing ALL findings holistically; splitting would lose cross-category ranking ability |
| LLM-based prioritization | Algorithmic scoring (weighted formula over overlap strength + severity) | LLM judgment captures nuanced interactions between findings that a formula would miss; a hybrid approach where the LLM assigns a structured likelihood with rationale is the right balance |
| Separate responses file | Combined questions+responses with collapsible sections | Separate files ensure true spoiler-free preparation; the candidate cannot accidentally see answers while reviewing questions |

**Installation:**
```bash
# No new npm dependencies needed
# All question prediction is done by an LLM subagent reading upstream JSON files
# TypeScript types + writers use existing project dependencies
```

## Architecture Patterns

### Recommended Project Structure

```
src/
  questions/
    types.ts              # PredictedQuestion, QuestionCategory, PreparationGuidance, SuggestedResponse, Likelihood
    types.test.ts         # Schema validation tests
    writer.ts             # Dual-document writer: questions file + responses file
    writer.test.ts        # Writer tests
    index.ts              # Barrel exports

.claude/
  agents/
    question-predictor.md # Subagent: synthesizes all upstream data into predicted questions

.defence/
  analysis/
    questions/
      predicted-questions.json     # Questions + prep guidance (NO responses) - canonical
      predicted-questions.md       # Human-readable questions document
      suggested-responses.json     # Model answers keyed by question ID - canonical
      suggested-responses.md       # Human-readable responses (spoiler document)
```

### Pattern 1: Traceability Links

**What:** Every predicted question links back to the specific upstream findings and opponent data that generated it. This enables the candidate (and downstream mock defence agent) to understand WHY each question was predicted.

**When to use:** All predicted questions.

**Example type structure:**
```typescript
interface PredictedQuestion {
  id: string;                     // e.g., "Q-001"
  question: string;               // The actual question text
  category: QuestionCategory;     // methodology | literature | contribution | limitations | future_work
  likelihood: Likelihood;         // very_likely | likely | possible
  likelihoodRationale: string;    // Why this likelihood (references overlap + severity)

  // Traceability: what generated this question
  sourceFindings: string[];       // IDs from analysis findings (METH-001, LIT-003, etc.)
  sourceSections: string[];       // Thesis section IDs (sec-3.1, etc.)
  opponentAngle: string;          // How the opponent's expertise informs this question
  opponentPublications: string[]; // DOIs of relevant opponent papers

  // Preparation materials
  preparationGuidance: PreparationGuidance;
}
```

**Why:** The core value proposition is "predict what the opponent will ask based on the intersection of their expertise and your thesis." Without traceability, the questions are just generic prompts. With traceability, the candidate can see exactly which thesis weakness + opponent expertise intersection generated each question.

### Pattern 2: Separate Documents (Spoiler-Free Design)

**What:** The writer produces TWO separate output document pairs: (1) predicted questions with preparation guidance (no model answers), and (2) suggested responses linked by question ID. The candidate studies the questions first, attempts to formulate their own answers, then consults the responses document when stuck.

**When to use:** Always -- this is a core requirement (QUES-04).

**Data flow:**
```
Single agent produces full QuestionPredictionOutput
         |
         v
Writer splits into two documents:
         |
         +---> predicted-questions.json/.md (questions + prep guidance, NO answers)
         |
         +---> suggested-responses.json/.md (question ID -> model answer)
```

**Why:** This is how real defence preparation works. Candidates need to practice formulating answers, not just reading pre-made responses. The separate document preserves this pedagogical flow while still providing help when the candidate is stuck.

### Pattern 3: Likelihood Prioritization from Upstream Data

**What:** Questions are ranked by likelihood, derived from two sources: (1) overlap strength from the overlap matrix (how closely the question area matches the opponent's expertise), and (2) weakness severity from analysis findings (how serious the vulnerability is).

**When to use:** All predicted questions.

**Prioritization logic (for the agent prompt):**
```
very_likely:
  - Overlap: "strong" or "critical" high-risk area
  - Finding severity: "critical" or "major"
  - The opponent has published directly on this topic

likely:
  - Overlap: "strong" or "moderate"
  - Finding severity: "major" or "minor"
  - The opponent has related expertise

possible:
  - Overlap: "moderate" or "weak"
  - No specific analysis finding, but the topic is in the opponent's research domain
  - Or: analysis finding exists but overlap is only tangential
```

**Why:** Without prioritization, the candidate cannot decide where to focus limited preparation time. The likelihood ranking directly addresses the core value: "predict the MOST LIKELY questions."

### Pattern 4: Subagent File-Based Communication (Established)

**What:** The question-predictor agent reads ALL upstream JSON files and writes output via the TypeScript writer. No in-memory data passing.

**Data flow:**
```
.defence/thesis/thesis.json ---------------+
                                           |
.defence/opponent/{slug}/                  |
  opponent-profile.json ---------------+   |
                                       |   |
.defence/analysis/methodology/         |   |
  methodology-analysis.json -------+   |   |
                                   |   |   |
.defence/analysis/literature/      |   |   |
  literature-analysis.json ----+   |   |   |
                               |   |   |   |
.defence/analysis/logic/       |   |   |   |
  logic-analysis.json -----+   |   |   |   |
                            |   |   |   |   |
.defence/analysis/overlap/  |   |   |   |   |
  overlap-analysis.json -+  |   |   |   |   |
                         |  |   |   |   |   |
                         v  v   v   v   v   v
                    Question Predictor Agent
                            |
                            v
              .defence/analysis/questions/
                predicted-questions.json
                predicted-questions.md
                suggested-responses.json
                suggested-responses.md
                            |
                            v
              .defence/status.json (questions_generated: true)
```

### Pattern 5: Question Categories Matching Defence Reality

**What:** Five categories that map to the actual structure of a PhD defence examination, not arbitrary labels.

**Categories:**
| Category | What It Covers | Primary Source |
|----------|---------------|---------------|
| `methodology` | Statistical choices, design decisions, sampling, controls, measurement | Methodology analysis findings |
| `literature` | Missing citations, outdated references, uncited opponent papers, coverage gaps | Literature analysis findings + opponent uncited papers |
| `contribution` | Novelty of contribution, significance, generalizability, comparison to existing work | Overlap analysis (where opponent's existing work challenges novelty) |
| `limitations` | Acknowledged and unacknowledged limitations, threats to validity, scope boundaries | Logic analysis findings (unsupported claims, weak conclusions) |
| `future_work` | Extensions, unanswered questions, broader implications, next steps | Overlap analysis (where opponent's expertise suggests directions) + logic findings |

**Why:** These five categories cover the standard structure of PhD defence questioning across disciplines. They also map cleanly to the four Phase 4 analysis types, with "contribution" and "future_work" drawing primarily from overlap analysis (opponent perspective on the work's significance and direction).

### Anti-Patterns to Avoid

- **Generic defence questions not tied to the thesis:** "How would you defend your methodology?" is useless. "Why did you use convenience sampling (n=45) instead of stratified random sampling, given your claim about population-level generalizability (Section 3.2)?" is what we want. The agent prompt MUST enforce thesis-specific questions with section references.

- **Questions without traceability:** Every question must cite specific analysis findings (by ID) and/or specific opponent publications. If a question cannot be traced to an upstream finding or opponent expertise area, it should not be generated.

- **Mixing responses into the questions document:** The questions document must NOT contain model answers. Preparation guidance (talking points, evidence to cite, traps to avoid) is included, but the actual "here is how to answer this" content goes in the separate responses document.

- **Flat unranked question list:** Questions must be sorted by likelihood (very_likely first). Within the same likelihood level, group by category for readability.

- **Generating too many questions:** A useful prediction is 15-30 questions, not 100. The agent should focus on quality and specificity over quantity. Better to have 20 highly specific, well-sourced questions than 50 vague ones.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Question synthesis from multi-source analysis | Rule-based question template engine | LLM subagent reading all analysis JSON files | The synthesis of overlap strength, finding severity, opponent expertise, and thesis content into natural-language questions requires LLM judgment |
| Prioritization algorithm | Weighted scoring formula over numeric inputs | LLM judgment with structured likelihood enum and rationale | Overlap strength and finding severity are categorical, not numeric; the interaction effects between different findings and opponent angles are too nuanced for a formula |
| Markdown report generation | Template engine | TypeScript `lines.push()` pattern (established) | Project already uses this pattern in analysis writer, opponent writer, and thesis writer |
| Question deduplication | Fuzzy string matching on question text | LLM synthesis (single agent produces non-overlapping questions) | Because a single agent produces all questions in one pass, it naturally avoids duplicates; post-hoc dedup is unnecessary |

**Key insight:** The entire value of Phase 5 is in the LLM synthesis -- combining multiple analysis perspectives, opponent expertise, and thesis content into specific, prioritized questions. The TypeScript code handles type definitions, validation, output splitting (questions vs responses), and formatting.

## Common Pitfalls

### Pitfall 1: Questions That Are Generic Defence Questions, Not Thesis-Specific

**What goes wrong:** The agent produces questions like "What is the significance of your research?" or "How does your work contribute to the field?" -- questions any examiner would ask about any thesis.

**Why it happens:** The agent falls back on its training data about "common PhD defence questions" instead of synthesizing from the actual analysis findings.

**How to avoid:** The agent prompt must REQUIRE that every question references at least one of: (1) a specific analysis finding by ID, (2) a specific thesis section, (3) a specific opponent publication. The prompt should include examples of generic vs. specific questions and explicitly forbid the generic pattern. A quality check at the end should verify that no question lacks traceability links.

**Warning signs:** Questions that could apply to any thesis in any field; questions with empty `sourceFindings` arrays; questions that do not mention specific thesis sections or content.

### Pitfall 2: Responses Leaking Into the Questions Document

**What goes wrong:** The questions markdown file contains full model answers, defeating the spoiler-free preparation design.

**Why it happens:** The writer function does not properly separate questions from responses, or the agent includes answer content in the `preparationGuidance` field.

**How to avoid:** The type system enforces the boundary: `PredictedQuestion` contains `preparationGuidance` (talking points, evidence to cite, traps to avoid) but NOT a model answer. `SuggestedResponse` is a separate type with the full answer. The writer function writes two separate files and MUST verify that the questions file contains no response content. The agent prompt must distinguish between "preparation guidance" (hints about what to focus on) and "suggested response" (a complete answer).

**Warning signs:** The `predicted-questions.md` file contains paragraphs of answer text; the `preparationGuidance.keyPoints` contain full sentences that read like answers rather than topic pointers.

### Pitfall 3: All Questions Have the Same Likelihood

**What goes wrong:** Every question is rated "likely" with no discrimination, making prioritization meaningless.

**Why it happens:** The agent does not consult the overlap matrix when assigning likelihood, or treats all findings equally regardless of severity and overlap strength.

**How to avoid:** The agent prompt must explicitly instruct the agent to: (1) check each question's source sections against the overlap matrix for overlap strength, (2) check finding severity, (3) assign likelihood using the prioritization rubric. The prompt should require that the final output has questions in all three likelihood levels (very_likely, likely, possible). If everything is "likely," the agent is not discriminating.

**Warning signs:** All questions have the same likelihood; `likelihoodRationale` strings are vague or identical; no questions rated "very_likely" or "possible."

### Pitfall 4: Ignoring the Overlap Matrix for Contribution/Future Work Questions

**What goes wrong:** The agent generates methodology and literature questions from analysis findings but fails to generate contribution and future work questions from the overlap matrix.

**Why it happens:** The overlap matrix is structurally different from findings lists (it is a matrix, not a flat list), so the agent may not know how to extract questions from it.

**How to avoid:** The agent prompt must explicitly instruct: "For contribution questions, examine the overlap matrix high-risk areas where the opponent has published on the same topic -- these are areas where the opponent will challenge the novelty of the candidate's contribution. For future work questions, examine overlap areas where the opponent's research suggests directions the candidate did not explore."

**Warning signs:** No "contribution" or "future_work" category questions; all questions come from methodology/literature/logic findings; the overlap analysis data is not referenced in any question's `sourceFindings`.

### Pitfall 5: Context Window Pressure from Reading All Upstream Files

**What goes wrong:** The agent reads thesis.json (potentially large), four analysis JSON files, and one or more opponent profiles, exceeding its effective context window and producing degraded output.

**Why it happens:** Phase 5 is a synthesis task that requires ALL upstream data simultaneously, unlike Phase 4 where each agent had focused input.

**How to avoid:** The agent should read upstream data strategically: (1) Read thesis.json for metadata and section list ONLY (not full content -- the analysis findings already reference specific sections), (2) Read opponent profile for themes, methodological preferences, and publications (not full abstracts for all 50 publications), (3) Read all four analysis JSON files in full (these are the primary input). This keeps the effective input to analysis findings + opponent profile summary + thesis metadata, which is manageable.

**Warning signs:** Questions only reference early sections of the thesis; later analysis findings are ignored; the agent produces noticeably fewer questions than the analysis findings would support.

### Pitfall 6: Missing Status Update

**What goes wrong:** Questions are generated successfully but `status.json` still shows `questions_generated: false`.

**Why it happens:** The writer does not update the status field, or the status update path is wrong.

**How to avoid:** The writer function must update `status.json` with `questions_generated: true` as part of the write operation. This is a boolean field (unlike the per-analysis-type `analyses` object), which simplifies the update.

**Warning signs:** Running `/defence-prep:status` shows questions as not generated after the predictor has run.

## Code Examples

### Predicted Question Type (src/questions/types.ts)

```typescript
// Source: Project conventions (zod validation, discriminated unions, ISO timestamps)

import { z } from "zod";

/** Question categories matching PhD defence examination structure */
export const QuestionCategorySchema = z.enum([
  "methodology",
  "literature",
  "contribution",
  "limitations",
  "future_work",
]);
export type QuestionCategory = z.infer<typeof QuestionCategorySchema>;

/** Likelihood of the opponent asking this question */
export const LikelihoodSchema = z.enum([
  "very_likely",
  "likely",
  "possible",
]);
export type Likelihood = z.infer<typeof LikelihoodSchema>;

/** Preparation guidance: hints without full answers */
export const PreparationGuidanceSchema = z.object({
  keyPoints: z.array(z.string()),         // 3-5 bullet points to cover
  evidenceToReference: z.array(z.string()), // Specific thesis sections, figures, tables to cite
  trapsToAvoid: z.array(z.string()),       // Common mistakes when answering this type of question
});
export type PreparationGuidance = z.infer<typeof PreparationGuidanceSchema>;

/** A single predicted defence question */
export const PredictedQuestionSchema = z.object({
  id: z.string(),                          // Q-001, Q-002, etc.
  question: z.string(),                    // The full question text
  category: QuestionCategorySchema,
  likelihood: LikelihoodSchema,
  likelihoodRationale: z.string(),         // Why this likelihood rating

  // Traceability
  sourceFindings: z.array(z.string()),     // e.g., ["METH-001", "OVERLAP-003"]
  sourceSections: z.array(z.string()),     // e.g., ["sec-3.1", "sec-3.2"]
  opponentAngle: z.string(),              // How opponent expertise relates
  opponentPublications: z.array(z.string()), // DOIs

  // Preparation
  preparationGuidance: PreparationGuidanceSchema,
});
export type PredictedQuestion = z.infer<typeof PredictedQuestionSchema>;

/** A suggested response for a predicted question (separate document) */
export const SuggestedResponseSchema = z.object({
  questionId: z.string(),                  // References PredictedQuestion.id
  response: z.string(),                    // Full model answer text
  keyArguments: z.array(z.string()),       // Core arguments to make
  supportingEvidence: z.array(z.string()), // Data, figures, references to cite
  tone: z.string(),                        // e.g., "Acknowledge the limitation, then pivot to mitigation steps"
});
export type SuggestedResponse = z.infer<typeof SuggestedResponseSchema>;

/** Metadata for the question prediction output */
export const QuestionPredictionMetadataSchema = z.object({
  thesisTitle: z.string(),
  opponentName: z.string(),
  generatedAt: z.string(),               // ISO 8601
  totalQuestions: z.number(),
  categoryBreakdown: z.record(QuestionCategorySchema, z.number()),
  likelihoodBreakdown: z.record(LikelihoodSchema, z.number()),
  analysisInputs: z.object({
    methodologyFindings: z.number(),
    literatureFindings: z.number(),
    logicFindings: z.number(),
    overlapHighRiskAreas: z.number(),
  }),
});
export type QuestionPredictionMetadata = z.infer<typeof QuestionPredictionMetadataSchema>;

/** Full questions output (written to predicted-questions.json) */
export const QuestionPredictionOutputSchema = z.object({
  metadata: QuestionPredictionMetadataSchema,
  questions: z.array(PredictedQuestionSchema),
});
export type QuestionPredictionOutput = z.infer<typeof QuestionPredictionOutputSchema>;

/** Full responses output (written to suggested-responses.json) */
export const SuggestedResponsesOutputSchema = z.object({
  metadata: z.object({
    thesisTitle: z.string(),
    opponentName: z.string(),
    generatedAt: z.string(),
    totalResponses: z.number(),
    note: z.string(),  // "Consult these only after attempting your own answer"
  }),
  responses: z.array(SuggestedResponseSchema),
});
export type SuggestedResponsesOutput = z.infer<typeof SuggestedResponsesOutputSchema>;
```

### Writer Function Pattern (src/questions/writer.ts)

```typescript
// Source: Follows analysis/writer.ts dual-output pattern
// Key difference: produces TWO document pairs (questions + responses)

import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type { QuestionPredictionOutput, SuggestedResponsesOutput } from "./types.js";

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
  formatQuestionsMarkdown: (output: QuestionPredictionOutput) => string,
  formatResponsesMarkdown: (output: SuggestedResponsesOutput) => string,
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
    writeFileSync(questionsMdPath, formatQuestionsMarkdown(questions), "utf-8");

    // Write responses (separate spoiler document)
    writeFileSync(responsesJsonPath, JSON.stringify(responses, null, 2) + "\n", "utf-8");
    writeFileSync(responsesMdPath, formatResponsesMarkdown(responses), "utf-8");

    // Update status.json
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
```

### Questions Markdown Formatter

```typescript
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

  // Group by likelihood, then by category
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
```

### Responses Markdown Formatter

```typescript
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
```

### Barrel Exports (src/questions/index.ts)

```typescript
// Shared types
export type {
  QuestionCategory,
  Likelihood,
  PreparationGuidance,
  PredictedQuestion,
  SuggestedResponse,
  QuestionPredictionMetadata,
  QuestionPredictionOutput,
  SuggestedResponsesOutput,
} from "./types.js";

export {
  QuestionCategorySchema,
  LikelihoodSchema,
  PreparationGuidanceSchema,
  PredictedQuestionSchema,
  SuggestedResponseSchema,
  QuestionPredictionMetadataSchema,
  QuestionPredictionOutputSchema,
  SuggestedResponsesOutputSchema,
} from "./types.js";

// Writer
export {
  writeQuestionPrediction,
  formatQuestionsMarkdown,
  formatResponsesMarkdown,
} from "./writer.js";
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Generic "common defence questions" lists | LLM synthesis from structured analysis data specific to thesis + opponent | 2024-2025 (Claude 3.5+/GPT-4+) | Questions are specific to the intersection of thesis content and opponent expertise |
| Manual supervisor-guided preparation | Automated multi-perspective analysis feeding into question prediction | 2025 (multi-agent architectures) | Systematic coverage of all analysis perspectives, not just supervisor's intuition |
| Undifferentiated question lists | Likelihood-ranked questions with traceability | 2025 (structured LLM output) | Candidates can prioritize preparation time based on predicted importance |

**Deprecated/outdated:**
- Generic question banks (e.g., "100 common PhD defence questions"): These provide no thesis-specific or opponent-specific value. Every question in our output must be traced to specific upstream findings.
- Keyword extraction approaches for question generation: Keyword matching misses the semantic synthesis needed to predict what an expert examiner would actually ask.

## Open Questions

1. **Multiple opponents**
   - What we know: The config supports multiple opponents. Each opponent has their own profile and the analysis agents currently use the primary opponent.
   - What's unclear: Should Phase 5 generate one question set per opponent, or a combined set?
   - Recommendation: Generate one question set per opponent. The writer function accepts a single opponent name. The orchestrator (Phase 6) will invoke the question predictor once per opponent. Each opponent gets their own questions directory (e.g., `.defence/analysis/questions/{opponent-slug}/`). For v1, this can be simplified to run for the primary opponent only.

2. **Optimal question count**
   - What we know: Too few questions misses coverage; too many dilutes focus.
   - What's unclear: The ideal number depends on thesis size and analysis findings richness.
   - Recommendation: The agent should target 15-30 questions. The prompt should instruct: "Generate 15-30 questions. Aim for at least 2-3 questions per category, with more in categories that have richer upstream findings. If analysis findings are sparse, generate fewer high-quality questions rather than padding with generic ones."

3. **Follow-up question chains**
   - What we know: Real defence questions often lead to follow-ups. A question about methodology might lead to "And how would you address this if you were to redo the study?"
   - What's unclear: Should the prediction include potential follow-up chains?
   - Recommendation: Defer follow-up chains to Phase 7 (Mock Defence), where the interactive agent can dynamically generate follow-ups based on the candidate's response. Phase 5 focuses on the initial predicted questions. However, the `trapsToAvoid` field in preparation guidance can hint at likely follow-up directions.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | `vitest.config.ts` (exists, globals: true) |
| Quick run command | `npx vitest run src/questions/` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| QUES-01 | Questions are specific with sourceFindings and opponentPublications | manual-only | Manual: requires LLM subagent execution to verify specificity | N/A (LLM synthesis) |
| QUES-02 | Each question has a valid category field | unit | `npx vitest run src/questions/types.test.ts -x` | Wave 0 |
| QUES-03 | Each question includes preparationGuidance with keyPoints, evidenceToReference, trapsToAvoid | unit | `npx vitest run src/questions/types.test.ts -x` | Wave 0 |
| QUES-04 | Writer produces separate questions and responses files | unit | `npx vitest run src/questions/writer.test.ts -x` | Wave 0 |
| QUES-05 | Questions have likelihood field and are sorted by likelihood | unit | `npx vitest run src/questions/types.test.ts -x` | Wave 0 |
| QUES-01-05 | Writer produces correct JSON and markdown for both documents | unit | `npx vitest run src/questions/writer.test.ts -x` | Wave 0 |
| QUES-01-05 | All type schemas validate correctly | unit | `npx vitest run src/questions/types.test.ts -x` | Wave 0 |

### Sampling Rate

- **Per task commit:** `npx vitest run src/questions/`
- **Per wave merge:** `npm test` (full suite including config, thesis, opponent, and analysis tests)
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/questions/types.ts` -- PredictedQuestion, SuggestedResponse, QuestionPredictionOutput, SuggestedResponsesOutput schemas
- [ ] `src/questions/types.test.ts` -- Schema validation tests for all question-related types
- [ ] `src/questions/writer.ts` -- Dual-document writer (questions + responses) with two markdown formatters
- [ ] `src/questions/writer.test.ts` -- Tests for writer: file creation, content separation, status update
- [ ] `src/questions/index.ts` -- Barrel exports
- [ ] `.claude/agents/question-predictor.md` -- Subagent prompt for question synthesis

## Sources

### Primary (HIGH confidence)

- Project codebase: `src/analysis/types.ts`, `src/analysis/methodology.ts`, `src/analysis/literature.ts`, `src/analysis/logic.ts`, `src/analysis/overlap.ts` -- Upstream data structures that Phase 5 consumes. Directly inspected.
- Project codebase: `src/analysis/writer.ts` -- Established dual-output writer pattern. Directly inspected.
- Project codebase: `src/opponent/types.ts` -- OpponentProfile, ResearchTheme, UncitedPaper types. Directly inspected.
- Project codebase: `src/thesis/types.ts` -- ThesisStructure, Section types. Directly inspected.
- Project codebase: `src/config/defaults.ts` -- `DEFAULT_STATUS.questions_generated` field (boolean). Directly inspected.
- Project codebase: `.claude/agents/methodology-analyst.md`, `.claude/agents/overlap-analyst.md` -- Established subagent prompt pattern. Directly inspected.
- Phase 4 research and summaries: `04-RESEARCH.md`, `04-01-SUMMARY.md`, `04-02-SUMMARY.md` -- Architecture patterns, finding ID conventions, agent prompt structure. Directly inspected.

### Secondary (MEDIUM confidence)

- PhD defence examination patterns: Based on established academic conventions across disciplines. The five question categories (methodology, literature, contribution, limitations, future work) are standard in most PhD defence formats.
- Spoiler-free preparation design: Pedagogical principle that candidates benefit from attempting answers before consulting model responses. Well-established in test preparation methodology.

### Tertiary (LOW confidence)

- Optimal question count (15-30): Based on practical defence preparation experience; exact number may need adjustment based on real thesis complexity and analysis richness.
- Likelihood prioritization accuracy: The mapping from overlap strength + finding severity to question likelihood is heuristic; effectiveness depends on LLM judgment quality during synthesis.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- No new dependencies; uses existing project libraries (zod, vitest) and Claude Code subagent architecture
- Architecture: HIGH -- Follows established patterns from Phases 2-4 (dual output, barrel exports, subagent prompts, file-based communication, status tracking). Key innovation is the two-document split (questions vs responses) which extends the existing pattern
- Pitfalls: HIGH -- Based on direct analysis of project architecture and understanding of what makes question prediction useful vs. useless
- Output schemas: HIGH -- Type designs are directly derived from the requirements (categories, likelihood, preparation guidance, separate responses) with clear traceability to upstream types
- Agent prompt: MEDIUM -- Prompt structure follows established analysis agent pattern, but synthesis across multiple upstream sources is more complex than single-analysis agents; effectiveness depends on iterative tuning

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable domain; synthesis architecture is well-understood from Phases 2-4)
