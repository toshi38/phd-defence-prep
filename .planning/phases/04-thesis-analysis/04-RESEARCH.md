# Phase 4: Thesis Analysis - Research

**Researched:** 2026-03-16
**Domain:** LLM-powered academic thesis analysis via Claude Code subagents, structured critique output, opponent-thesis overlap mapping
**Confidence:** HIGH

## Summary

Phase 4 builds four LLM-powered analysis agents that read the parsed thesis (`thesis.json`) and opponent profile (`opponent-profile.json`) to produce structured critiques from complementary perspectives: methodology, literature gaps, logical weaknesses, and opponent-thesis overlap. These are Claude Code subagents (`.claude/agents/*.md`) that use the Agent tool to spawn, not traditional NLP pipelines. Each agent reads the same input data but produces independent output, so all four can run in parallel.

The implementation follows established project patterns: a TypeScript module (`src/analysis/`) defines output types (zod-validated), writer functions (dual JSON + markdown output), and barrel exports. Each agent has a prompt file in `.claude/agents/` that instructs it to read input files, analyze thesis content section-by-section, and write structured findings using the writer utilities. The output directory is `.defence/analysis/` with subdirectories per analysis type, and status is tracked in `.defence/status.json` under the existing `analyses` object.

The key challenge is prompt engineering: each agent needs precise instructions about what constitutes a finding, how to reference specific thesis sections, and how to structure severity/confidence ratings. The agents must avoid generic critiques and instead produce thesis-specific, section-referenced findings that downstream Phase 5 (Question Prediction) can consume.

**Primary recommendation:** Build a `src/analysis/` module with shared types, per-analysis-type schemas, writer functions, and four agent prompt files. Each agent reads `thesis.json` sections and `opponent-profile.json`, produces findings as typed JSON arrays, and calls writer functions for dual output. Types should use discriminated unions for analysis-type-specific fields.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ANAL-01 | Methodology critique agent identifies statistical issues, missing controls, sample size concerns, and design gaps | Agent reads thesis sections, identifies methodology patterns, outputs `MethodologyFinding[]` with severity, section references, and specific issue descriptions |
| ANAL-02 | Literature gap agent identifies important uncited papers, outdated references, and missing opponent citations | Agent reads thesis references + opponent profile (uncitedRelevantPapers, publications), cross-references to find gaps, outputs `LiteratureFinding[]` with gap type and importance |
| ANAL-03 | Logical weakness agent identifies unsupported claims, weak conclusions, and assumption gaps | Agent reads thesis sections, identifies logical structure, outputs `LogicFinding[]` with claim text, weakness type, and suggested strengthening |
| ANAL-04 | Overlap mapping agent maps opponent research themes against thesis chapters to identify intersection areas | Agent reads opponent researchThemes + thesis sections, produces `OverlapMapping` with theme-chapter matrix and risk scores |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | ^3.24.0 | Schema validation for analysis output types | Already in project; used for all validation; ensures agent output conforms to expected structure |
| vitest | ^3.0.0 | Testing writer functions and type validation | Already in project |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | - | - | No new npm dependencies needed. Analysis agents are LLM-powered subagents that read/write files. TypeScript code handles type definitions and output formatting only |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| LLM subagents for analysis | Traditional NLP (spaCy, NLTK) | LLM agents produce richer, more contextual critiques; NLP tools would need extensive domain-specific training and miss nuance |
| Zod for output validation | JSON Schema | Zod integrates with TypeScript types; already in project; provides runtime validation |
| Four separate agents | Single monolithic agent | Four agents can run in parallel, have focused prompts, and produce cleaner outputs; a single agent would face context window pressure with large theses |

**Installation:**
```bash
# No new npm dependencies needed
# All analysis is done by LLM subagents reading/writing files
# TypeScript types + writers use existing project dependencies
```

## Architecture Patterns

### Recommended Project Structure

```
src/
  analysis/
    types.ts            # Shared types: Finding, Severity, AnalysisMetadata
    methodology.ts      # MethodologyFinding type, methodology-specific schemas
    literature.ts       # LiteratureFinding type, literature gap schemas
    logic.ts            # LogicFinding type, logical weakness schemas
    overlap.ts          # OverlapMapping type, overlap matrix schemas
    writer.ts           # Dual-output writer (JSON + markdown) for all analysis types
    writer.test.ts      # Tests for writer formatting and file output
    index.ts            # Barrel exports

.claude/
  agents/
    methodology-analyst.md    # Subagent: methodology critique
    literature-analyst.md     # Subagent: literature gap analysis
    logic-analyst.md          # Subagent: logical weakness analysis
    overlap-analyst.md        # Subagent: overlap mapping

.defence/
  analysis/
    methodology/
      methodology-analysis.json    # Canonical data for downstream agents
      methodology-analysis.md      # Human-readable critique
    literature/
      literature-analysis.json
      literature-analysis.md
    logic/
      logic-analysis.json
      logic-analysis.md
    overlap/
      overlap-analysis.json
      overlap-analysis.md
```

### Pattern 1: Section-Referenced Findings

**What:** Every finding references specific thesis sections by ID (matching `Section.id` from thesis.json). This enables downstream Phase 5 to map findings to specific thesis content when generating questions.

**When to use:** All four analysis agents.

**Example output structure:**
```typescript
// Every finding anchors to specific thesis sections
interface BaseFinding {
  id: string;                    // e.g., "METH-001"
  sectionIds: string[];          // References to Section.id from thesis.json
  sectionTitles: string[];       // Human-readable section references
  description: string;           // What was found
  severity: "critical" | "major" | "minor";
  confidence: "high" | "medium" | "low";
  quote: string | null;          // Direct quote from thesis that triggered the finding
  recommendation: string;        // What the candidate should do about it
}
```

### Pattern 2: Analysis-Type Discriminated Union

**What:** Each analysis type extends the base finding with type-specific fields, using a discriminated union so downstream consumers can switch on analysis type.

**When to use:** When defining the combined analysis output type.

**Example:**
```typescript
// Each analysis type adds its own specific fields
interface MethodologyFinding extends BaseFinding {
  type: "methodology";
  issueCategory: "statistical" | "design" | "sampling" | "measurement" | "controls" | "replication";
}

interface LiteratureFinding extends BaseFinding {
  type: "literature";
  gapType: "uncited_important" | "outdated_reference" | "missing_opponent_citation" | "incomplete_coverage";
  relatedPublication: string | null;  // DOI or title of the missing/relevant paper
}

interface LogicFinding extends BaseFinding {
  type: "logic";
  weaknessType: "unsupported_claim" | "weak_conclusion" | "unstated_assumption" | "logical_fallacy" | "overgeneralization";
  claimText: string;  // The specific claim that is problematic
}

type AnalysisFinding = MethodologyFinding | LiteratureFinding | LogicFinding;
```

### Pattern 3: Subagent File-Based Communication

**What:** Agents read input from `.defence/thesis/thesis.json` and `.defence/opponent/{slug}/opponent-profile.json`, then write output via TypeScript writer functions to `.defence/analysis/{type}/`. No in-memory data passing.

**When to use:** All four analysis agents. This follows the Phase 2-3 pattern where JSON is the canonical data interchange format.

**Data flow:**
```
.defence/thesis/thesis.json --------+
                                    |
.defence/opponent/{slug}/           |
  opponent-profile.json --------+   |
                                |   |
                                v   v
                    +----> Methodology Agent ---> .defence/analysis/methodology/
                    |
Agent spawner ---+--+----> Literature Agent  ---> .defence/analysis/literature/
(orchestrator    |  |
or manual)       |  +----> Logic Agent       ---> .defence/analysis/logic/
                 |  |
                 |  +----> Overlap Agent     ---> .defence/analysis/overlap/
                 |
                 +----> Update .defence/status.json (analyses.{type}: "complete")
```

### Pattern 4: Parallel Agent Execution

**What:** All four analysis agents can run in parallel because they read the same input files and write to separate output directories. No dependencies between the four agents.

**When to use:** When the orchestrator (Phase 6) spawns them, or when testing manually. Claude Code supports running subagents in parallel.

**Why:** A thesis with 20+ sections is substantial content. Running four sequential agents would be slow. Parallel execution reduces total wall time to the longest single agent.

### Pattern 5: Per-Analysis Subdirectory Output

**What:** Each analysis type gets its own subdirectory under `.defence/analysis/` containing both `.json` and `.md` files. This follows the per-opponent subdirectory pattern from Phase 3.

**When to use:** All analysis output.

**Why:** Clean separation. Each analysis type's files are self-contained. The orchestrator can check for the existence of `{type}/{type}-analysis.json` to determine if that analysis is complete.

### Pattern 6: Overlap Matrix Structure

**What:** The overlap mapping is structurally different from the other three analyses. Instead of a list of findings, it produces a matrix mapping opponent research themes to thesis chapters, with risk scores for each intersection.

**When to use:** ANAL-04 only.

**Example:**
```typescript
interface OverlapMapping {
  metadata: AnalysisMetadata;
  themeChapterMatrix: ThemeChapterIntersection[];
  highRiskAreas: HighRiskArea[];
  summary: string;
}

interface ThemeChapterIntersection {
  theme: {
    name: string;
    description: string;
  };
  chapters: Array<{
    sectionId: string;
    sectionTitle: string;
    overlapStrength: "strong" | "moderate" | "weak" | "none";
    overlapDescription: string;
  }>;
}

interface HighRiskArea {
  rank: number;
  theme: string;
  sectionId: string;
  sectionTitle: string;
  riskLevel: "critical" | "high" | "moderate";
  reason: string;
  opponentPapers: string[];  // DOIs of relevant opponent papers
}
```

### Anti-Patterns to Avoid

- **Generic critiques not tied to thesis content:** Every finding MUST reference specific section IDs and ideally include a direct quote. "The methodology could be stronger" is useless; "Section 3.2 (Survey Design) uses convenience sampling (n=45) without discussing selection bias" is actionable.

- **Monolithic agent prompt:** Do not create a single agent that does all four analyses. The context window would be overwhelmed by a large thesis, and the agent would lose focus. Four focused agents produce better results.

- **Duplicating thesis content in agent output:** Agents should reference sections by ID and include brief quotes, not copy entire sections into their output. The reader can cross-reference with the thesis files.

- **Inventing findings the LLM cannot verify:** The agent should only identify issues it can actually detect from the thesis text. It should not fabricate statistical concerns about methods it does not have enough detail to evaluate. When uncertain, the agent should use `confidence: "low"` and note what additional information would be needed.

- **Ignoring the opponent profile in non-overlap analyses:** While the overlap agent is the primary consumer of opponent data, the literature and methodology agents also benefit from knowing the opponent's preferred methodologies and research themes. The literature agent specifically needs the opponent's uncitedRelevantPapers list.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Section-level text analysis | Custom NLP tokenizer or parser | LLM subagent reading thesis.json sections | LLM understands academic writing structure, methodology terminology, logical argumentation far better than rule-based NLP |
| Reference completeness checking | Custom citation parser | LLM subagent + opponent profile's uncitedRelevantPapers list | Phase 3 already identified uncited opponent papers; the literature agent enriches this with broader gap analysis |
| Logical argument detection | Argument mining NLP pipeline | LLM subagent reading section content | Argument mining is an active research area with low accuracy; LLMs handle natural language argumentation well |
| Theme-chapter overlap scoring | TF-IDF or embedding similarity | LLM subagent comparing research themes against section summaries | Semantic overlap requires understanding research concepts, not just word frequency; LLM judgment is more accurate for this |
| Markdown report generation | Template engine (Handlebars, EJS) | TypeScript string building (established pattern) | Project already uses `lines.push()` pattern in both thesis and opponent writers; no template engine needed for structured reports |

**Key insight:** These are LLM-powered analysis tasks, not traditional NLP. The subagents are Claude instances reading academic text and applying expert judgment. The TypeScript code handles type definitions, validation, and output formatting -- not the analysis itself.

## Common Pitfalls

### Pitfall 1: Context Window Overflow with Large Theses

**What goes wrong:** A thesis with 30+ sections of substantial content exceeds the agent's effective context window when loaded all at once, causing degraded analysis quality in later sections.

**Why it happens:** The agent prompt instructs it to read the entire `thesis.json`, which for a 200-page thesis could be 100K+ tokens of text content alone.

**How to avoid:** Agent prompts should instruct the agent to process sections in batches. Read `thesis.json` for metadata and section list (IDs, titles, word counts), then read individual section markdown files (`.defence/thesis/{filename}.md`) in groups of 3-5 sections. Aggregate findings across batches. The section markdown files were created in Phase 2 precisely for this purpose.

**Warning signs:** Agent produces findings only for early chapters; later chapters get vague or no findings.

### Pitfall 2: Generic Findings Without Section References

**What goes wrong:** Agent produces findings like "The methodology could be improved" without citing specific sections, quotes, or concrete issues.

**Why it happens:** The agent prompt is too vague about what constitutes a finding, or the agent prioritizes covering all sections over providing depth.

**How to avoid:** Agent prompts must explicitly require: (1) section ID reference, (2) a direct quote or specific detail from the thesis, (3) a concrete description of the issue, (4) a specific recommendation. The prompt should include examples of good vs. bad findings. Set a quality floor: "Do not report a finding unless you can cite the specific text that triggered it."

**Warning signs:** Findings array is full of entries with empty `quote` fields and vague `description` strings.

### Pitfall 3: Literature Agent Duplicating Phase 3 Work

**What goes wrong:** The literature gap agent re-discovers the same uncited opponent papers that Phase 3 already identified, or worse, contradicts Phase 3's findings.

**Why it happens:** The agent is not aware of (or does not read) the opponent profile's `uncitedRelevantPapers` field.

**How to avoid:** The literature agent prompt MUST instruct the agent to read the opponent profile first and incorporate its `uncitedRelevantPapers` list as a starting point. The agent then adds value by: (1) identifying important papers from OTHER authors that are uncited, (2) flagging outdated references, (3) identifying incomplete literature coverage in specific subfields. The agent's output should reference Phase 3 findings, not duplicate them.

**Warning signs:** Literature findings contain "opponent paper X is not cited" entries that exactly match the opponent profile's uncitedRelevantPapers.

### Pitfall 4: Overlap Agent Producing Flat Lists Instead of a Matrix

**What goes wrong:** The overlap agent produces a flat list of "theme X relates to chapter Y" entries instead of a structured matrix that shows the full intersection landscape.

**Why it happens:** The agent prompt does not clearly specify the matrix output structure, so the agent defaults to a simpler list format.

**How to avoid:** The overlap agent prompt must explicitly describe the matrix structure: for each opponent research theme, evaluate its overlap with EVERY thesis chapter/section, producing an `overlapStrength` rating. Then synthesize the matrix into a ranked list of high-risk areas. Provide a concrete example of the expected output structure in the prompt.

**Warning signs:** Overlap output has no "none" ratings -- every intersection is rated as having some overlap, which suggests the agent is not actually discriminating.

### Pitfall 5: Inconsistent Finding IDs Across Analyses

**What goes wrong:** Finding IDs collide across analysis types (e.g., both methodology and logic analyses produce findings with ID "001"), making it impossible for downstream Phase 5 to reference specific findings.

**Why it happens:** Each agent generates IDs independently without a namespace prefix.

**How to avoid:** Define ID prefixes per analysis type: `METH-001`, `LIT-001`, `LOGIC-001`, `OVERLAP-001`. Include the prefix convention in each agent prompt and in the type definitions. The writer function should validate that IDs use the correct prefix.

**Warning signs:** Phase 5 cannot unambiguously reference a specific finding from the analysis output.

### Pitfall 6: Status.json Not Updated After Analysis

**What goes wrong:** Analysis completes successfully but the status.json `analyses` object still shows `"pending"` for the completed analysis type.

**Why it happens:** The agent forgets to update status.json, or the status update code path is not clear in the prompt.

**How to avoid:** Each agent prompt must include a final step: "Update `.defence/status.json` by reading it, setting `analyses.{type}` to `"complete"`, updating `last_updated`, and writing it back." The writer function could also handle this as part of the write operation.

**Warning signs:** Running `/defence-prep:status` shows analyses as pending after they have been run.

## Code Examples

### Shared Analysis Types (src/analysis/types.ts)

```typescript
// Source: Project conventions (zod validation, discriminated unions, ISO timestamps)

import { z } from "zod";

/** Severity levels for analysis findings */
export const SeveritySchema = z.enum(["critical", "major", "minor"]);
export type Severity = z.infer<typeof SeveritySchema>;

/** Confidence in the finding */
export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

/** Metadata common to all analysis outputs */
export const AnalysisMetadataSchema = z.object({
  analysisType: z.enum(["methodology", "literature", "logic", "overlap"]),
  thesisTitle: z.string(),
  opponentName: z.string(),
  analyzedAt: z.string(),   // ISO 8601
  sectionsCovered: z.number(),
  totalFindings: z.number(),
});
export type AnalysisMetadata = z.infer<typeof AnalysisMetadataSchema>;

/** Base finding that all specific finding types extend */
export const BaseFindingSchema = z.object({
  id: z.string(),
  sectionIds: z.array(z.string()),
  sectionTitles: z.array(z.string()),
  description: z.string(),
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
  quote: z.string().nullable(),
  recommendation: z.string(),
});
export type BaseFinding = z.infer<typeof BaseFindingSchema>;
```

### Methodology Finding Type (src/analysis/methodology.ts)

```typescript
import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const MethodologyIssueCategorySchema = z.enum([
  "statistical",
  "design",
  "sampling",
  "measurement",
  "controls",
  "replication",
]);
export type MethodologyIssueCategory = z.infer<typeof MethodologyIssueCategorySchema>;

export const MethodologyFindingSchema = BaseFindingSchema.extend({
  type: z.literal("methodology"),
  issueCategory: MethodologyIssueCategorySchema,
});
export type MethodologyFinding = z.infer<typeof MethodologyFindingSchema>;

export const MethodologyAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(MethodologyFindingSchema),
});
export type MethodologyAnalysis = z.infer<typeof MethodologyAnalysisSchema>;
```

### Literature Finding Type (src/analysis/literature.ts)

```typescript
import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const LiteratureGapTypeSchema = z.enum([
  "uncited_important",
  "outdated_reference",
  "missing_opponent_citation",
  "incomplete_coverage",
]);
export type LiteratureGapType = z.infer<typeof LiteratureGapTypeSchema>;

export const LiteratureFindingSchema = BaseFindingSchema.extend({
  type: z.literal("literature"),
  gapType: LiteratureGapTypeSchema,
  relatedPublication: z.string().nullable(), // DOI or title
});
export type LiteratureFinding = z.infer<typeof LiteratureFindingSchema>;

export const LiteratureAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(LiteratureFindingSchema),
});
export type LiteratureAnalysis = z.infer<typeof LiteratureAnalysisSchema>;
```

### Logic Finding Type (src/analysis/logic.ts)

```typescript
import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const LogicWeaknessTypeSchema = z.enum([
  "unsupported_claim",
  "weak_conclusion",
  "unstated_assumption",
  "logical_fallacy",
  "overgeneralization",
]);
export type LogicWeaknessType = z.infer<typeof LogicWeaknessTypeSchema>;

export const LogicFindingSchema = BaseFindingSchema.extend({
  type: z.literal("logic"),
  weaknessType: LogicWeaknessTypeSchema,
  claimText: z.string(), // The specific claim that is problematic
});
export type LogicFinding = z.infer<typeof LogicFindingSchema>;

export const LogicAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(LogicFindingSchema),
});
export type LogicAnalysis = z.infer<typeof LogicAnalysisSchema>;
```

### Overlap Mapping Type (src/analysis/overlap.ts)

```typescript
import { z } from "zod";
import { AnalysisMetadataSchema } from "./types.js";

export const OverlapStrengthSchema = z.enum(["strong", "moderate", "weak", "none"]);
export type OverlapStrength = z.infer<typeof OverlapStrengthSchema>;

export const RiskLevelSchema = z.enum(["critical", "high", "moderate"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const ThemeChapterIntersectionSchema = z.object({
  theme: z.object({
    name: z.string(),
    description: z.string(),
  }),
  chapters: z.array(z.object({
    sectionId: z.string(),
    sectionTitle: z.string(),
    overlapStrength: OverlapStrengthSchema,
    overlapDescription: z.string(),
  })),
});
export type ThemeChapterIntersection = z.infer<typeof ThemeChapterIntersectionSchema>;

export const HighRiskAreaSchema = z.object({
  rank: z.number(),
  theme: z.string(),
  sectionId: z.string(),
  sectionTitle: z.string(),
  riskLevel: RiskLevelSchema,
  reason: z.string(),
  opponentPapers: z.array(z.string()), // DOIs
});
export type HighRiskArea = z.infer<typeof HighRiskAreaSchema>;

export const OverlapAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  themeChapterMatrix: z.array(ThemeChapterIntersectionSchema),
  highRiskAreas: z.array(HighRiskAreaSchema),
  summary: z.string(),
});
export type OverlapAnalysis = z.infer<typeof OverlapAnalysisSchema>;
```

### Writer Function Pattern (src/analysis/writer.ts)

```typescript
// Source: Follows opponent/writer.ts and thesis/writer.ts dual-output pattern

import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type { AnalysisMetadata } from "./types.js";
import type { MethodologyAnalysis } from "./methodology.js";
import type { LiteratureAnalysis } from "./literature.js";
import type { LogicAnalysis } from "./logic.js";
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

    // Update status.json
    updateAnalysisStatus(basePath, analysisType);

    return { success: true, paths: { json: jsonPath, markdown: markdownPath, directory } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Update .defence/status.json analyses.{type} to "complete".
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
```

### Agent Prompt Structure (example: methodology-analyst.md)

```markdown
---
name: methodology-analyst
description: Analyzes thesis methodology for statistical issues, design gaps, missing controls, and sampling concerns. Use when thesis has been parsed and methodology critique is needed.
tools: Read, Write, Bash, Glob, Grep
model: inherit
---

# Methodology Analysis Agent

You analyze a PhD thesis for methodology weaknesses that a defence opponent would probe.

## Input

1. Read `.defence/thesis/thesis.json` for section metadata (IDs, titles, structure)
2. Read individual section files from `.defence/thesis/` for full content
3. Read `.defence/opponent/{slug}/opponent-profile.json` for the opponent's
   methodological preferences (to prioritize issues the opponent would notice)

## Analysis Process

For each thesis section that contains methodology content:
1. Identify the research methods described
2. Evaluate statistical approaches for correctness and completeness
3. Check for missing controls or comparison groups
4. Assess sample size adequacy and power analysis
5. Look for measurement validity and reliability concerns
6. Identify replication concerns

## Output

Write findings using `writeAnalysis()` from `src/analysis/writer.ts`.
Each finding MUST include:
- A unique ID with prefix "METH-" (e.g., METH-001)
- At least one section ID reference
- A direct quote from the thesis
- Concrete description of the issue
- Severity: critical/major/minor
- A specific recommendation

Do NOT produce generic findings. Every finding must cite specific thesis text.
```

### Barrel Exports Pattern (src/analysis/index.ts)

```typescript
// Public API for analysis module

// Shared types
export type {
  Severity,
  Confidence,
  AnalysisMetadata,
  BaseFinding,
} from "./types.js";

export {
  SeveritySchema,
  ConfidenceSchema,
  AnalysisMetadataSchema,
  BaseFindingSchema,
} from "./types.js";

// Methodology analysis
export type { MethodologyFinding, MethodologyAnalysis } from "./methodology.js";
export { MethodologyFindingSchema, MethodologyAnalysisSchema } from "./methodology.js";

// Literature analysis
export type { LiteratureFinding, LiteratureAnalysis } from "./literature.js";
export { LiteratureFindingSchema, LiteratureAnalysisSchema } from "./literature.js";

// Logic analysis
export type { LogicFinding, LogicAnalysis } from "./logic.js";
export { LogicFindingSchema, LogicAnalysisSchema } from "./logic.js";

// Overlap analysis
export type {
  OverlapAnalysis,
  ThemeChapterIntersection,
  HighRiskArea,
} from "./overlap.js";
export {
  OverlapAnalysisSchema,
  ThemeChapterIntersectionSchema,
  HighRiskAreaSchema,
} from "./overlap.js";

// Writer
export { writeAnalysis } from "./writer.js";
export type { AnalysisOutput, AnalysisType } from "./writer.js";
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual thesis review checklists | LLM-powered automated critique | 2024-2025 (GPT-4/Claude 3.5+ capability level) | LLMs can read full thesis sections and produce structured critiques with specific references |
| Rule-based NLP for argument mining | LLM agents for logical analysis | 2024 (reasoning model improvements) | LLMs detect nuanced logical weaknesses that rule-based systems miss |
| Keyword overlap for literature gap detection | LLM semantic comparison + structured reference data | 2023-2024 | Combining structured citation data (Phase 3) with LLM semantic analysis produces more accurate gap detection |
| Single monolithic reviewer prompt | Specialized focused agents | 2025 (Claude Code subagent architecture) | Each agent has a focused context and clear output schema, producing higher quality results |

**Deprecated/outdated:**
- Embedding-based overlap detection alone: While embeddings can find surface-level similarity, they miss conceptual overlap that requires understanding research concepts. LLM judgment is more reliable for the overlap mapping task.
- Traditional NLP argument mining (e.g., ArgMining shared tasks): Accuracy is too low for production use; LLMs surpass these systems for thesis-level argument analysis.

## Open Questions

1. **Section batch size for large theses**
   - What we know: Large theses (200+ pages) may have 30+ sections. Reading all content at once risks context window degradation.
   - What's unclear: The optimal batch size (3, 5, 10 sections at a time) depends on section length and model context limits.
   - Recommendation: Start with 5 sections per batch. Agent prompts should include logic to read section word counts from thesis.json and adjust batch size if sections are very long (>5000 words). If the total thesis is under 50,000 words, read it all at once.

2. **Multiple opponents**
   - What we know: The config supports multiple opponents. Each opponent has their own profile.
   - What's unclear: Should each analysis run once (combining all opponent profiles) or once per opponent? The overlap mapping is naturally per-opponent.
   - Recommendation: Run each analysis once using the primary opponent's profile. The literature agent should check ALL opponents' uncitedRelevantPapers. The overlap agent should map ALL opponents' themes. The orchestrator (Phase 6) can manage this.

3. **Finding quality threshold**
   - What we know: LLMs can produce both insightful and trivial findings. There is no objective quality metric.
   - What's unclear: Should agents self-filter low-quality findings, or should they produce everything and let the user filter?
   - Recommendation: Agents should self-filter using the severity/confidence system. Findings below `minor` severity should be omitted. The agent prompt should include examples of findings that are too trivial to include.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | `vitest.config.ts` (exists, globals: true) |
| Quick run command | `npx vitest run src/analysis/` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ANAL-01 | Methodology critique identifies issues per thesis section | manual-only | Manual: requires LLM subagent execution | N/A (LLM analysis) |
| ANAL-02 | Literature gap identifies uncited papers, outdated refs, missing opponent citations | manual-only | Manual: requires LLM subagent execution | N/A (LLM analysis) |
| ANAL-03 | Logical weakness identifies unsupported claims, weak conclusions | manual-only | Manual: requires LLM subagent execution | N/A (LLM analysis) |
| ANAL-04 | Overlap mapping shows opponent themes vs thesis chapters | manual-only | Manual: requires LLM subagent execution | N/A (LLM analysis) |
| ANAL-01-04 | Writer produces correct JSON and markdown for all analysis types | unit | `npx vitest run src/analysis/writer.test.ts -x` | Wave 0 |
| ANAL-01-04 | Analysis type schemas validate correctly | unit | `npx vitest run src/analysis/types.test.ts -x` | Wave 0 |

### Sampling Rate

- **Per task commit:** `npx vitest run src/analysis/`
- **Per wave merge:** `npm test` (full suite including config, thesis, and opponent tests)
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/analysis/types.ts` -- shared type definitions (AnalysisMetadata, BaseFinding, Severity, Confidence)
- [ ] `src/analysis/methodology.ts` -- MethodologyFinding type and schema
- [ ] `src/analysis/literature.ts` -- LiteratureFinding type and schema
- [ ] `src/analysis/logic.ts` -- LogicFinding type and schema
- [ ] `src/analysis/overlap.ts` -- OverlapAnalysis type and schema
- [ ] `src/analysis/writer.ts` + `src/analysis/writer.test.ts` -- dual-output writer with unit tests
- [ ] `src/analysis/index.ts` -- barrel exports
- [ ] `.claude/agents/methodology-analyst.md` -- subagent prompt
- [ ] `.claude/agents/literature-analyst.md` -- subagent prompt
- [ ] `.claude/agents/logic-analyst.md` -- subagent prompt
- [ ] `.claude/agents/overlap-analyst.md` -- subagent prompt

## Sources

### Primary (HIGH confidence)

- [Claude Code Subagents Documentation](https://code.claude.com/docs/en/sub-agents) -- Complete subagent configuration including YAML frontmatter fields, file location, tool access, parallel execution, and best practices. Verified March 2026.
- Project codebase: `src/opponent/writer.ts`, `src/thesis/writer.ts` -- Established dual-output pattern (JSON + markdown). Directly inspected.
- Project codebase: `src/opponent/types.ts`, `src/thesis/types.ts` -- Established type definition pattern. Directly inspected.
- Project codebase: `.claude/agents/opponent-researcher.md` -- Established subagent prompt pattern. Directly inspected.
- Project codebase: `src/config/defaults.ts` -- `DEFAULT_STATUS.analyses` with four keys (methodology, literature, logic, overlap). Directly inspected.
- Project codebase: `CLAUDE.md` -- Output directory structure `.defence/analysis/` documented. Directly inspected.

### Secondary (MEDIUM confidence)

- [Claude Structured Outputs Documentation](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) -- Zod integration for structured output validation
- Phase 3 Research (`03-RESEARCH.md`) -- Established patterns for subagent file-based communication, dual-output, status tracking

### Tertiary (LOW confidence)

- Optimal section batch size for large theses -- Based on general context window management experience; exact threshold needs testing with real thesis data
- LLM academic analysis quality -- Literature suggests LLMs can produce structured academic critiques, but quality varies with prompt engineering; the specific prompt designs need iterative refinement

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- No new dependencies; uses existing project libraries (zod, vitest) and Claude Code subagent architecture
- Architecture: HIGH -- Follows established patterns from Phases 2-3 (dual output, barrel exports, subagent prompts, file-based communication, status tracking)
- Pitfalls: HIGH -- Based on direct analysis of project architecture, Claude Code subagent documentation, and LLM analysis patterns
- Output schemas: MEDIUM -- Type designs are well-grounded in requirements but may need refinement during implementation based on actual LLM output quality
- Agent prompts: MEDIUM -- Prompt structure follows established opponent-researcher pattern, but effectiveness depends on iterative tuning

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable domain; subagent architecture is mature)
