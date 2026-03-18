# Phase 8: Dynamic Agents - Research

**Researched:** 2026-03-18
**Domain:** Dynamic LLM subagent generation from thesis content analysis, template-based prompt specialization, integration with existing analysis pipeline
**Confidence:** HIGH

## Summary

Phase 8 extends the existing four-agent analysis system (methodology, literature, logic, overlap) with dynamically generated specialized agents tailored to the specific topics, methods, and domain vocabulary discovered in a candidate's thesis. The current base agents are general-purpose: they critique any thesis on broad dimensions. Dynamic agents fill the gap by providing deeper, topic-specific critiques that a domain-expert opponent would raise -- for example, a "Bayesian Statistics Specialist" agent for a thesis using Bayesian methods, or a "Qualitative Coding Rigor" agent for a mixed-methods thesis.

The implementation follows established project patterns: a TypeScript module (`src/dynamic-agents/`) defines the topic detector, prompt generator, and output writer using zod-validated types. The topic detector reads `thesis.json` (from Phase 2) and existing analysis outputs (from Phase 4) to identify thesis-specific topics/methods that warrant deeper analysis. The prompt generator uses base/template agent prompts as starting points and specializes them with thesis-specific context. Generated agent prompts are written to `.defence/analysis/dynamic/` as markdown files, and their output follows the existing `BaseFinding` schema so it integrates seamlessly with the question prediction pipeline.

The key architectural decision is that dynamic agents produce findings in the same `BaseFinding` format as the four base agents, with a `DYNA-` ID prefix. This means the question predictor (Phase 5) can consume dynamic agent output without modification -- it already reads all analysis JSON files from `.defence/analysis/`. The dynamic agents are an additive layer, not a replacement for the base agents.

**Primary recommendation:** Build a `src/dynamic-agents/` module with three components: (1) a topic detector that reads thesis.json and identifies specialization opportunities, (2) a prompt generator that creates specialized agent prompts from base templates, (3) a writer that stores generated prompts and their analysis output. Add a coordinator agent prompt in `.claude/agents/dynamic-agent-coordinator.md` that orchestrates the detection-generation-execution cycle.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DYNA-01 | System reads thesis content and identifies key topics/methods requiring specialized analysis | Topic detector reads thesis.json sections and existing analysis findings to identify thesis-specific topics (e.g., specific statistical methods, domain-specific frameworks, novel terminology) that would benefit from deeper critique beyond what the base agents provide |
| DYNA-02 | System generates specialized sub-agent prompts based on discovered thesis topics | Prompt generator takes base/template agent prompts and injects thesis-specific context (topic description, relevant sections, opponent expertise alignment) to create focused agent prompts written to `.defence/analysis/dynamic/` |
| DYNA-03 | Base/template agents exist for common defence patterns (methodology, literature, theory) | Base templates are structured markdown files in `src/dynamic-agents/templates/` covering common specialization patterns: domain-methodology-deep-dive, theoretical-framework-critique, interdisciplinary-bridge-analysis. These serve as starting points that the generator fills with thesis-specific content |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | ^3.24.0 | Schema validation for topic detection output, generated prompt metadata, dynamic analysis findings | Already in project; used for all validation |
| vitest | ^3.0.0 | Testing topic detector, prompt generator, and writer | Already in project |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | - | - | No new npm dependencies. Dynamic agents are LLM-powered subagents. TypeScript code handles type definitions, topic detection heuristics, prompt template assembly, and output formatting |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| LLM-based topic detection | Keyword extraction (TF-IDF, RAKE) | LLM understands academic context and can identify topics that warrant specialized critique, not just frequent terms. Keyword extraction would miss methodological nuance |
| Template-based prompt generation | Fully LLM-generated prompts from scratch | Templates ensure structural consistency with the existing agent ecosystem (frontmatter, input/output sections, quality standards). LLM fills in the domain-specific content within the template structure |
| Storing generated prompts as markdown files | In-memory prompt construction only | File-based prompts are inspectable, reproducible, and follow the `.claude/agents/` pattern. Users can review and edit generated prompts before execution |

**Installation:**
```bash
# No new npm dependencies needed
# Dynamic agents use existing project infrastructure
```

## Architecture Patterns

### Recommended Project Structure

```
src/
  dynamic-agents/
    types.ts              # DynamicTopic, SpecializedPrompt, DynamicAnalysis schemas
    types.test.ts         # Schema validation tests
    detector.ts           # Topic detection: reads thesis.json, identifies specialization opportunities
    detector.test.ts      # Tests for topic detection logic
    generator.ts          # Prompt generation: fills templates with thesis-specific context
    generator.test.ts     # Tests for prompt generation
    templates/            # Base template markdown files
      methodology-deep-dive.md    # Template for method-specific deep analysis
      theoretical-framework.md    # Template for theory critique
      interdisciplinary.md        # Template for cross-discipline analysis
    writer.ts             # Writes generated prompts and dynamic analysis output
    writer.test.ts        # Writer tests
    index.ts              # Barrel exports

.claude/
  agents/
    dynamic-agent-coordinator.md  # Orchestrator for detect -> generate -> execute cycle

.defence/
  analysis/
    dynamic/
      topics-detected.json        # Output of topic detection
      generated-agents/           # Generated specialized prompts
        bayesian-statistics.md    # Example: generated agent prompt
        qualitative-coding.md     # Example: generated agent prompt
      results/                    # Output of dynamic agent execution
        bayesian-statistics/
          dynamic-analysis.json   # Findings in BaseFinding format
          dynamic-analysis.md     # Human-readable critique
        qualitative-coding/
          dynamic-analysis.json
          dynamic-analysis.md
```

### Pattern 1: Topic Detection from Thesis Content

**What:** The topic detector reads `thesis.json` sections to identify specific topics, methods, frameworks, or techniques that are significant enough to warrant a specialized analysis agent. It also cross-references with existing Phase 4 analysis findings to avoid duplicating coverage.

**When to use:** First step of the dynamic agent pipeline.

**Detection strategy:**
```typescript
// The detector identifies "specialization opportunities" -- topics where
// a general-purpose agent's analysis would be shallow, but a specialized
// agent could provide deeper, more actionable critique.

interface DynamicTopic {
  id: string;                     // e.g., "topic-bayesian-methods"
  name: string;                   // e.g., "Bayesian Statistical Methods"
  description: string;            // What the topic is and why it needs specialized analysis
  relevantSectionIds: string[];   // Thesis sections where this topic appears
  detectedFrom: "thesis_content" | "methodology" | "framework" | "domain_technique";
  baseTemplate: string;           // Which template to use: "methodology-deep-dive" | "theoretical-framework" | "interdisciplinary"
  opponentRelevance: string;      // How this topic relates to opponent expertise (if at all)
}
```

**What to detect:**
1. Specific statistical or analytical methods (Bayesian inference, SEM, grounded theory, etc.)
2. Domain-specific theoretical frameworks (Activity Theory, TAM, Actor-Network Theory, etc.)
3. Interdisciplinary bridges (CS thesis using psychology frameworks, etc.)
4. Novel or unusual methodological combinations
5. Topics where existing Phase 4 findings flagged issues but lacked depth

### Pattern 2: Template-Based Prompt Generation

**What:** Base templates provide the structural skeleton of an agent prompt (frontmatter, input/output sections, quality standards, module reference). The generator fills in topic-specific content: what to look for, what questions to ask, what the opponent's angle would be.

**When to use:** After topic detection identifies specialization opportunities.

**Template structure:**
```markdown
---
name: {generated-agent-name}
description: {generated-description}
tools: Read, Write, Bash, Glob, Grep
model: inherit
---

# {Topic Name} Specialist Analysis Agent

You analyze a PhD thesis for {topic-specific} weaknesses that a defence
opponent would probe. You focus specifically on {topic area}, providing
deeper critique than the general {base-type} analysis.

## Context

{Injected: thesis title, relevant sections, opponent expertise alignment}

## Analysis Process

{Template-defined steps, customized with topic-specific evaluation criteria}

## Output

{Standard BaseFinding output using DYNA- prefix}

## Quality Standards

{Template-defined quality standards with topic-specific examples}
```

### Pattern 3: Dynamic Findings Extend BaseFinding

**What:** Dynamic agent findings use the same `BaseFinding` schema with a `type: "dynamic"` discriminant and additional fields for the topic and generating template. This ensures they integrate seamlessly with the existing question prediction pipeline.

**When to use:** All dynamic agent output.

**Example:**
```typescript
interface DynamicFinding extends BaseFinding {
  type: "dynamic";
  topicId: string;          // Links back to detected topic
  topicName: string;        // Human-readable topic name
  specialistArea: string;   // What specialized knowledge this finding required
}

interface DynamicAnalysis {
  metadata: {
    analysisType: "dynamic";
    thesisTitle: string;
    opponentName: string;
    analyzedAt: string;
    sectionsCovered: number;
    totalFindings: number;
    topicId: string;
    topicName: string;
    generatedFrom: string;  // Template name
  };
  findings: DynamicFinding[];
}
```

### Pattern 4: Coordinator Agent Orchestration

**What:** A coordinator agent (`.claude/agents/dynamic-agent-coordinator.md`) manages the full detect-generate-execute cycle. It reads thesis data, runs topic detection, generates prompts, then dispatches each generated agent. This follows the same pattern as the prepare skill dispatching analysis agents.

**When to use:** When the orchestrator pipeline (Phase 6) reaches the dynamic agents stage, or when run manually.

**Execution flow:**
```
thesis.json + opponent-profile.json + Phase 4 analysis outputs
    |
    v
[Topic Detection] -- identifies 2-5 specialization topics
    |
    v
[Prompt Generation] -- creates specialized agent prompts from templates
    |
    v
[Agent Execution] -- dispatches each generated agent via context:fork
    |
    v
.defence/analysis/dynamic/results/{topic}/dynamic-analysis.json
```

### Pattern 5: Additive Integration with Existing Pipeline

**What:** Dynamic agents are an optional, additive layer. The existing pipeline (Phases 2-6) works without them. When dynamic agent output exists, the question predictor reads it alongside the four base analyses. The pipeline status module can optionally track dynamic agent completion.

**When to use:** Integration with the orchestrator and question prediction.

**Integration approach:**
- Dynamic agent output goes to `.defence/analysis/dynamic/results/{topic-slug}/`
- Each topic's output is a standard `dynamic-analysis.json` following `DynamicAnalysis` schema
- The question predictor (Phase 5) already reads from `.defence/analysis/` -- it can be instructed to also scan `dynamic/results/*/dynamic-analysis.json`
- Pipeline status treats dynamic agents as optional: the pipeline is "complete" without them, but status reports their presence when they exist

### Anti-Patterns to Avoid

- **Generating too many specialized agents:** The detector should be selective. A thesis on machine learning does not need separate agents for "neural networks", "deep learning", "convolutional networks", and "transformer architectures" -- those are sub-topics of one specialization. Target 2-5 specialized agents maximum.

- **Duplicating base agent coverage:** If the methodology agent already critiques statistical methods in general, a "Statistics Specialist" agent that does the same thing at the same level is wasteful. Dynamic agents must go DEEPER than base agents on their specific topic, not wider.

- **Generating prompts without structure:** Free-form LLM-generated prompts will be inconsistent. Templates enforce the project's agent prompt conventions (frontmatter, input/output sections, quality standards, module reference, finding ID prefixes).

- **Breaking the finding schema:** Dynamic agent findings MUST conform to `BaseFinding` + dynamic-specific extensions. If they produce arbitrary JSON, the question predictor cannot consume them.

- **Making dynamic agents a required pipeline stage:** The pipeline must work without dynamic agents. They are an enhancement, not a gate. If topic detection finds nothing worth specializing, the system should report "no specialized analysis needed" and continue.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Topic identification from thesis text | Custom NLP topic modeler | LLM-based detection reading thesis.json sections | LLM understands academic topic significance and methodology naming better than unsupervised topic modeling |
| Prompt template rendering | Template engine (Handlebars, EJS) | String interpolation in TypeScript (project convention) | Project already uses `lines.push()` pattern everywhere; no template engine needed for structured text assembly |
| Dynamic finding output format | New custom schema | Extend existing `BaseFinding` schema | Ensures compatibility with existing question predictor and downstream consumers |
| Agent dispatch | Custom process spawner | `context:fork` via Claude Code agent architecture | Follows existing orchestrator pattern for running subagents |
| Output directory management | Custom directory resolver | Extend existing `DEFENCE_DIRS` and writer patterns | Follows `.defence/analysis/` convention used by all Phase 4 outputs |

**Key insight:** Dynamic agents are a prompt engineering challenge, not a software engineering challenge. The TypeScript code handles type definitions, template management, and output formatting. The actual analysis work is done by LLM subagents reading academic text -- just like the existing four base agents.

## Common Pitfalls

### Pitfall 1: Over-Specialization (Too Many Agents)

**What goes wrong:** The topic detector identifies 10+ topics, generating 10+ specialized agents that each find 2-3 low-quality findings. The result is noisy and overwhelming.

**Why it happens:** No quality threshold on detected topics. Every research method or framework mentioned in the thesis gets its own agent.

**How to avoid:** Set a minimum significance threshold: a topic must appear in at least 2 thesis sections AND relate to a methodology or framework (not just a mentioned concept). Cap generated agents at 5. The detector should also check whether the base agents already adequately cover the topic -- if the methodology agent already produced high-confidence findings about statistical method X, no need for a "Statistical Method X Specialist."

**Warning signs:** More than 5 generated agents; agents producing fewer than 2 findings each; findings that duplicate base agent output.

### Pitfall 2: Generated Prompts That Drift from Project Conventions

**What goes wrong:** Generated agent prompts lack the quality standards, section-reference requirements, or finding format specifications that make the base agents effective.

**Why it happens:** The prompt generator produces free-form text instead of filling structured templates.

**How to avoid:** Use rigid templates with clearly marked injection points. The template defines ALL structural elements (frontmatter, input/output format, quality standards, error handling, constraints). The generator ONLY fills in: topic name, topic description, relevant section IDs, evaluation criteria, and example findings. Quality standards and finding format requirements are baked into the template, not generated.

**Warning signs:** Generated prompts missing frontmatter, missing quality standard sections, or not requiring DYNA- ID prefixes.

### Pitfall 3: Topic Detection Producing Generic Topics

**What goes wrong:** The detector identifies topics like "research methodology" or "literature review" instead of specific methods or frameworks.

**Why it happens:** The detection operates at too high a level of abstraction.

**How to avoid:** Detection criteria must require specificity. "Uses Bayesian methods" is a valid topic. "Has a methodology section" is not. The detector should look for named methods (SEM, grounded theory, ANOVA, etc.), named frameworks (TAM, UTAUT, Activity Theory, etc.), and domain-specific techniques. A good test: would an expert in this specific topic ask different questions than a generalist?

**Warning signs:** Detected topics that could apply to any thesis in the field.

### Pitfall 4: Dynamic Agents Not Integrating with Question Prediction

**What goes wrong:** Dynamic agents produce output, but the question predictor does not read it, so the specialized analysis does not influence the predicted questions.

**Why it happens:** The question predictor only reads from the four hardcoded analysis paths.

**How to avoid:** The question predictor agent prompt must be updated to also scan `.defence/analysis/dynamic/results/*/dynamic-analysis.json` for additional findings. Since dynamic findings use the `BaseFinding` schema, they can be processed identically to base findings -- just with `DYNA-` ID prefixes. The dynamic analysis metadata includes the `topicName` field, which the question predictor can use to frame questions around the specialist topic.

**Warning signs:** After running dynamic agents, the predicted questions do not reference any DYNA-* finding IDs.

### Pitfall 5: Template Agents That Are Too Narrow or Too Broad

**What goes wrong:** The base templates are either so narrow they only apply to one thesis type, or so broad they provide no structure beyond what the base agents already do.

**Why it happens:** Template design did not consider the range of thesis types.

**How to avoid:** Three templates cover the major specialization patterns: (1) methodology-deep-dive for specific analytical methods, (2) theoretical-framework for named frameworks/models, (3) interdisciplinary for cross-discipline bridges. Each template has clear injection points and evaluation criteria appropriate to its pattern. The generator selects the right template based on the detected topic's `detectedFrom` field.

**Warning signs:** All generated agents use the same template; templates produce findings indistinguishable from base agent output.

## Code Examples

### Dynamic Topic Schema (src/dynamic-agents/types.ts)

```typescript
// Source: Project conventions (zod validation, established type patterns)

import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "../analysis/types.js";

/** Categorization of how a topic was detected */
export const TopicSourceSchema = z.enum([
  "thesis_content",      // Found by reading thesis sections
  "methodology",         // Specific method identified in methodology sections
  "framework",           // Named theoretical framework
  "domain_technique",    // Domain-specific technique or approach
]);
export type TopicSource = z.infer<typeof TopicSourceSchema>;

/** Which base template to use for generation */
export const BaseTemplateSchema = z.enum([
  "methodology-deep-dive",
  "theoretical-framework",
  "interdisciplinary",
]);
export type BaseTemplate = z.infer<typeof BaseTemplateSchema>;

/** A detected topic that warrants specialized analysis */
export const DynamicTopicSchema = z.object({
  id: z.string(),                          // e.g., "topic-bayesian-methods"
  name: z.string(),                        // e.g., "Bayesian Statistical Methods"
  description: z.string(),                 // Why specialized analysis is warranted
  relevantSectionIds: z.array(z.string()), // Thesis sections where this topic appears
  detectedFrom: TopicSourceSchema,
  baseTemplate: BaseTemplateSchema,
  opponentRelevance: z.string(),           // How this relates to opponent expertise
  keywords: z.array(z.string()),           // Key terms for this topic
});
export type DynamicTopic = z.infer<typeof DynamicTopicSchema>;

/** Output of the topic detection step */
export const TopicDetectionOutputSchema = z.object({
  thesisTitle: z.string(),
  detectedAt: z.string(),                  // ISO 8601
  totalTopicsDetected: z.number(),
  topics: z.array(DynamicTopicSchema),
});
export type TopicDetectionOutput = z.infer<typeof TopicDetectionOutputSchema>;

/** Dynamic finding extends base with topic-specific fields */
export const DynamicFindingSchema = BaseFindingSchema.extend({
  type: z.literal("dynamic"),
  topicId: z.string(),
  topicName: z.string(),
  specialistArea: z.string(),
});
export type DynamicFinding = z.infer<typeof DynamicFindingSchema>;

/** Dynamic analysis output -- one per generated agent */
export const DynamicAnalysisMetadataSchema = AnalysisMetadataSchema.extend({
  analysisType: z.literal("dynamic"),
  topicId: z.string(),
  topicName: z.string(),
  generatedFrom: BaseTemplateSchema,
});
export type DynamicAnalysisMetadata = z.infer<typeof DynamicAnalysisMetadataSchema>;

export const DynamicAnalysisSchema = z.object({
  metadata: DynamicAnalysisMetadataSchema,
  findings: z.array(DynamicFindingSchema),
});
export type DynamicAnalysis = z.infer<typeof DynamicAnalysisSchema>;

/** Metadata for a generated prompt */
export const GeneratedPromptMetadataSchema = z.object({
  topicId: z.string(),
  topicName: z.string(),
  baseTemplate: BaseTemplateSchema,
  generatedAt: z.string(),
  promptPath: z.string(),                  // Path to generated .md file
  relevantSectionIds: z.array(z.string()),
});
export type GeneratedPromptMetadata = z.infer<typeof GeneratedPromptMetadataSchema>;
```

### Topic Detector (src/dynamic-agents/detector.ts)

```typescript
// Source: Project conventions (discriminated union returns, thesis.json structure)

import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type { TopicDetectionOutput, DynamicTopic, BaseTemplate } from "./types.js";

interface DetectorInput {
  basePath: string;
}

/**
 * Detect thesis topics that warrant specialized dynamic analysis agents.
 * Reads thesis.json and existing analysis findings to identify opportunities.
 *
 * This function provides the DATA for detection. The actual topic identification
 * is done by an LLM agent (the coordinator) that calls this function to gather
 * inputs, then applies judgment to select topics.
 */
export function gatherDetectorInputs(
  basePath: string,
):
  | { success: true; data: DetectorInputData }
  | { success: false; error: string } {
  const thesisPath = join(basePath, DEFENCE_DIR, "thesis", "thesis.json");
  if (!existsSync(thesisPath)) {
    return { success: false, error: "Thesis not yet parsed. Run thesis parsing first." };
  }

  try {
    const thesis = JSON.parse(readFileSync(thesisPath, "utf-8"));

    // Gather existing analysis findings for cross-reference
    const analysisTypes = ["methodology", "literature", "logic", "overlap"] as const;
    const existingFindings: Record<string, unknown> = {};
    for (const type of analysisTypes) {
      const path = join(basePath, DEFENCE_DIR, "analysis", type, `${type}-analysis.json`);
      if (existsSync(path)) {
        existingFindings[type] = JSON.parse(readFileSync(path, "utf-8"));
      }
    }

    // Gather opponent profiles
    const opponentDir = join(basePath, DEFENCE_DIR, "opponent");
    const opponents: unknown[] = [];
    if (existsSync(opponentDir)) {
      // Read opponent profiles for expertise cross-referencing
      // (directory listing done by caller)
    }

    return {
      success: true,
      data: {
        thesis,
        existingFindings,
        opponentDir,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

interface DetectorInputData {
  thesis: unknown;
  existingFindings: Record<string, unknown>;
  opponentDir: string;
}
```

### Prompt Generator Pattern (src/dynamic-agents/generator.ts)

```typescript
// Source: Project conventions (file-based output, string building)

import { readFileSync } from "fs";
import { join } from "path";
import type { DynamicTopic, GeneratedPromptMetadata } from "./types.js";

/**
 * Generate a specialized agent prompt from a base template and topic.
 * Returns the prompt markdown string and metadata.
 */
export function generatePrompt(
  topic: DynamicTopic,
  thesisTitle: string,
  opponentName: string,
  templateDir: string,
): { prompt: string; metadata: GeneratedPromptMetadata } {
  const templatePath = join(templateDir, `${topic.baseTemplate}.md`);
  const template = readFileSync(templatePath, "utf-8");

  const slug = topic.id.replace("topic-", "");

  // Replace template placeholders with topic-specific content
  const prompt = template
    .replace(/\{AGENT_NAME\}/g, `${topic.name} Specialist`)
    .replace(/\{AGENT_SLUG\}/g, slug)
    .replace(/\{TOPIC_NAME\}/g, topic.name)
    .replace(/\{TOPIC_DESCRIPTION\}/g, topic.description)
    .replace(/\{RELEVANT_SECTIONS\}/g, topic.relevantSectionIds.join(", "))
    .replace(/\{OPPONENT_RELEVANCE\}/g, topic.opponentRelevance)
    .replace(/\{THESIS_TITLE\}/g, thesisTitle)
    .replace(/\{OPPONENT_NAME\}/g, opponentName)
    .replace(/\{TOPIC_KEYWORDS\}/g, topic.keywords.join(", "))
    .replace(/\{TOPIC_ID\}/g, topic.id);

  const metadata: GeneratedPromptMetadata = {
    topicId: topic.id,
    topicName: topic.name,
    baseTemplate: topic.baseTemplate,
    generatedAt: new Date().toISOString(),
    promptPath: `generated-agents/${slug}.md`,
    relevantSectionIds: topic.relevantSectionIds,
  };

  return { prompt, metadata };
}
```

### Writer Pattern (src/dynamic-agents/writer.ts)

```typescript
// Source: Follows analysis/writer.ts dual-output pattern

import { mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type {
  TopicDetectionOutput,
  DynamicAnalysis,
  DynamicFinding,
  GeneratedPromptMetadata,
} from "./types.js";

const DYNAMIC_DIR = "analysis/dynamic";

/**
 * Write topic detection results to .defence/analysis/dynamic/.
 */
export function writeTopicDetection(
  basePath: string,
  output: TopicDetectionOutput,
):
  | { success: true; path: string }
  | { success: false; error: string } {
  try {
    const dir = join(basePath, DEFENCE_DIR, DYNAMIC_DIR);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, "topics-detected.json");
    writeFileSync(path, JSON.stringify(output, null, 2) + "\n", "utf-8");
    return { success: true, path };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Write a generated agent prompt to .defence/analysis/dynamic/generated-agents/.
 */
export function writeGeneratedPrompt(
  basePath: string,
  slug: string,
  promptContent: string,
  metadata: GeneratedPromptMetadata,
):
  | { success: true; paths: { prompt: string; metadata: string } }
  | { success: false; error: string } {
  try {
    const dir = join(basePath, DEFENCE_DIR, DYNAMIC_DIR, "generated-agents");
    mkdirSync(dir, { recursive: true });
    const promptPath = join(dir, `${slug}.md`);
    const metadataPath = join(dir, `${slug}.meta.json`);
    writeFileSync(promptPath, promptContent, "utf-8");
    writeFileSync(metadataPath, JSON.stringify(metadata, null, 2) + "\n", "utf-8");
    return { success: true, paths: { prompt: promptPath, metadata: metadataPath } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Write dynamic analysis output (JSON + markdown) for a specific topic.
 * Follows analysis/writer.ts pattern.
 */
export function writeDynamicAnalysis(
  basePath: string,
  topicSlug: string,
  analysis: DynamicAnalysis,
  formatMarkdown: (analysis: DynamicAnalysis) => string,
):
  | { success: true; paths: { json: string; markdown: string } }
  | { success: false; error: string } {
  try {
    const dir = join(basePath, DEFENCE_DIR, DYNAMIC_DIR, "results", topicSlug);
    mkdirSync(dir, { recursive: true });
    const jsonPath = join(dir, "dynamic-analysis.json");
    const mdPath = join(dir, "dynamic-analysis.md");
    writeFileSync(jsonPath, JSON.stringify(analysis, null, 2) + "\n", "utf-8");
    writeFileSync(mdPath, formatMarkdown(analysis), "utf-8");
    return { success: true, paths: { json: jsonPath, markdown: mdPath } };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Format a dynamic analysis as markdown.
 */
export function formatDynamicMarkdown(analysis: DynamicAnalysis): string {
  const lines: string[] = [];
  lines.push(`# ${analysis.metadata.topicName} -- Specialist Analysis`);
  lines.push("");
  lines.push(`| Field | Value |`);
  lines.push(`|-------|-------|`);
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
    lines.push(`### ${finding.id}: ${finding.description}`);
    lines.push("");
    lines.push(`**Severity:** ${finding.severity} | **Confidence:** ${finding.confidence} | **Specialist area:** ${finding.specialistArea}`);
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

  return lines.join("\n");
}
```

### Base Template Example (src/dynamic-agents/templates/methodology-deep-dive.md)

```markdown
---
name: {AGENT_SLUG}
description: "Specialized deep-dive analysis of {TOPIC_NAME} in the thesis. Generated from methodology-deep-dive template."
tools: Read, Write, Bash, Glob, Grep
model: inherit
---

# {AGENT_NAME}

You are a specialist analyst focusing on **{TOPIC_NAME}** in a PhD thesis.
Your goal is to provide DEEPER critique than the general methodology analysis
by applying domain-specific expertise in {TOPIC_DESCRIPTION}.

## Context

- **Thesis:** {THESIS_TITLE}
- **Focus sections:** {RELEVANT_SECTIONS}
- **Opponent relevance:** {OPPONENT_RELEVANCE}
- **Keywords:** {TOPIC_KEYWORDS}

## Input

1. **Read thesis metadata:** Load `.defence/thesis/thesis.json` for section list.
   Focus on sections: {RELEVANT_SECTIONS}.

2. **Read relevant sections:** Read the specific section content from thesis.json
   or individual `.defence/thesis/*.md` files for the sections listed above.

3. **Read existing methodology analysis (optional):** Check
   `.defence/analysis/methodology/methodology-analysis.json` to see what the
   general methodology agent already found. Your job is to go DEEPER on
   {TOPIC_NAME}, not repeat general findings.

## Analysis Process

As a {TOPIC_NAME} specialist, evaluate:

1. **Technical correctness:** Are the {TOPIC_NAME} techniques applied correctly?
   Are there common mistakes specific to this method?

2. **Assumptions:** What assumptions does {TOPIC_NAME} require? Are they met
   and documented in the thesis?

3. **Alternatives:** Are there more appropriate techniques within {TOPIC_NAME}
   that should have been considered?

4. **Reporting standards:** Does the thesis follow current reporting standards
   for {TOPIC_NAME} (e.g., specific guidelines, checklists)?

5. **Domain-specific pitfalls:** What are the known pitfalls of {TOPIC_NAME}
   that non-specialists commonly miss?

## Output

Write findings using the dynamic analysis writer. Each finding MUST have:

- ID with prefix `DYNA-` (e.g., DYNA-001, DYNA-002)
- `type`: "dynamic"
- `topicId`: "{TOPIC_ID}"
- `topicName`: "{TOPIC_NAME}"
- At least one section ID reference from the focus sections
- A direct quote from the thesis where possible
- `specialistArea`: brief label for what specialist knowledge was applied

Use `writeDynamicAnalysis()` from `src/dynamic-agents/writer.js` to write output.

## Quality Standards

### What Makes a GOOD Dynamic Finding

A good finding demonstrates specialist knowledge that a generalist would miss:

**Example:** "Section 3.4 applies Bayesian MCMC sampling with 1000 iterations
but does not report convergence diagnostics (Gelman-Rubin R-hat, effective
sample size). Quote: 'We ran the MCMC sampler for 1000 iterations and used
the posterior means.' Without convergence evidence, the posterior estimates
may be unreliable. Severity: major."

This is good because it: cites a domain-specific standard (convergence diagnostics),
identifies a specific omission, and explains why it matters.

### What Makes a BAD Finding (DO NOT produce these)

- "The statistical analysis could be more rigorous." -- Generic, not specialist.
- Repeating what the general methodology agent already found.
- Findings about topics outside {TOPIC_NAME}.

### Filtering Rules

- Do NOT produce findings with BOTH confidence: "low" AND severity: "minor"
- Every finding MUST reference at least one section ID
- Only report issues within your specialist domain of {TOPIC_NAME}
- If the general methodology analysis already covers a finding, skip it

## Error Handling

- If thesis.json does not exist: report error and stop
- If focus sections do not exist in thesis.json: warn and analyze available sections
- If no issues found: report "No specialist {TOPIC_NAME} findings" -- do not force findings

## Important Constraints

- Finding IDs MUST use the DYNA- prefix
- Stay within your specialist domain -- do not produce general findings
- Reference specific thesis text with quotes where possible
- Check existing methodology-analysis.json to avoid duplication
```

### Coordinator Agent Prompt Structure

```markdown
---
name: dynamic-agent-coordinator
description: "Coordinates dynamic agent generation: detects thesis topics, generates specialized prompts, and dispatches agents for deeper analysis."
tools: Read, Write, Bash, Glob, Grep
model: inherit
---

# Dynamic Agent Coordinator

You coordinate the dynamic agent pipeline: detect topics from the thesis
that warrant specialized analysis, generate focused agent prompts from
templates, and dispatch those agents for execution.

## Step 1: Read Inputs

[Read thesis.json, opponent profiles, and existing Phase 4 analysis outputs]

## Step 2: Detect Topics

[Analyze thesis content to identify 2-5 specialization opportunities]

## Step 3: Generate Prompts

[For each topic, select template and generate specialized prompt]

## Step 4: Write Generated Prompts

[Write prompts and metadata to .defence/analysis/dynamic/generated-agents/]

## Step 5: Execute Generated Agents

[Dispatch each generated agent via context:fork, collect results]

## Step 6: Report

[Summarize what was detected, generated, and found]
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Fixed analysis agents only | Dynamic agent generation based on content | 2025 (Claude Code subagent architecture maturity) | Enables thesis-specific critique depth without predicting every possible thesis topic |
| Manual prompt creation per thesis | Template-based automated prompt generation | 2024-2025 (prompt engineering best practices) | Scales specialist analysis to any thesis topic without manual prompt writing |
| One-size-fits-all critique prompts | Parameterized templates with injection points | 2025 (structured prompting conventions) | Maintains quality standards while allowing topic-specific customization |

**Deprecated/outdated:**
- Embedding-based topic detection alone: While embeddings find surface-level themes, they cannot assess whether a topic warrants specialized analysis. LLM judgment is needed to distinguish "thesis mentions Bayesian methods" from "thesis relies critically on Bayesian methods and a specialist could find deeper issues."
- Fully hardcoded agent sets: The four base agents provide good general coverage, but theses vary widely in their methodological and theoretical landscape. A bioinformatics thesis and an education thesis need different specialist agents.

## Open Questions

1. **How many dynamic agents is the right number?**
   - What we know: Too few provides no value; too many creates noise. The base agents already cover 4 perspectives.
   - What's unclear: The optimal cap (3? 5? 7?) depends on thesis complexity and context window budget.
   - Recommendation: Cap at 5 generated agents. The detector should rank topics by significance and only generate agents for the top 5. If the thesis is methodologically simple (single method, single framework), 1-2 may be sufficient.

2. **Should dynamic agents re-run when the thesis changes?**
   - What we know: The pipeline supports incremental runs (Phase 6). If the thesis is re-parsed, base analyses re-run.
   - What's unclear: Should topic detection and dynamic agents also re-run? Topics may change if thesis content changes.
   - Recommendation: Treat dynamic agent output like base analysis output: if the thesis is re-parsed, invalidate and re-run topic detection and dynamic agents. The file-existence check in the pipeline status module handles this naturally.

3. **How does the question predictor discover dynamic findings?**
   - What we know: The question predictor currently reads from four hardcoded analysis paths.
   - What's unclear: Whether to update the question predictor prompt or provide a discovery mechanism.
   - Recommendation: Update the question predictor prompt to also scan `.defence/analysis/dynamic/results/*/dynamic-analysis.json`. This is a minor prompt update, not a code change. The finding format is compatible since DynamicFinding extends BaseFinding.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | `vitest.config.ts` (exists) |
| Quick run command | `npx vitest run src/dynamic-agents/` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DYNA-01 | Topic detection identifies thesis-specific topics from thesis.json | unit | `npx vitest run src/dynamic-agents/detector.test.ts -x` | Wave 0 |
| DYNA-01 | DynamicTopic schema validates correctly | unit | `npx vitest run src/dynamic-agents/types.test.ts -x` | Wave 0 |
| DYNA-02 | Prompt generator produces valid agent prompts from templates | unit | `npx vitest run src/dynamic-agents/generator.test.ts -x` | Wave 0 |
| DYNA-02 | Generated prompts contain required frontmatter and sections | unit | `npx vitest run src/dynamic-agents/generator.test.ts -x` | Wave 0 |
| DYNA-02 | Writer outputs generated prompts and analysis results correctly | unit | `npx vitest run src/dynamic-agents/writer.test.ts -x` | Wave 0 |
| DYNA-03 | Base templates exist and have correct placeholder structure | unit | `npx vitest run src/dynamic-agents/generator.test.ts -x` | Wave 0 |
| DYNA-01-03 | Coordinator agent detects, generates, and executes dynamic agents | manual-only | Manual: requires LLM subagent execution | N/A (LLM coordination) |

### Sampling Rate

- **Per task commit:** `npx vitest run src/dynamic-agents/`
- **Per wave merge:** `npm test` (full suite)
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/dynamic-agents/types.ts` -- DynamicTopic, DynamicFinding, DynamicAnalysis, GeneratedPromptMetadata schemas
- [ ] `src/dynamic-agents/types.test.ts` -- Schema validation tests
- [ ] `src/dynamic-agents/detector.ts` -- Topic detection input gathering utility
- [ ] `src/dynamic-agents/detector.test.ts` -- Detector tests
- [ ] `src/dynamic-agents/generator.ts` -- Prompt generation from templates
- [ ] `src/dynamic-agents/generator.test.ts` -- Generator tests (including template placeholder validation)
- [ ] `src/dynamic-agents/templates/methodology-deep-dive.md` -- Base template for method specialization
- [ ] `src/dynamic-agents/templates/theoretical-framework.md` -- Base template for framework critique
- [ ] `src/dynamic-agents/templates/interdisciplinary.md` -- Base template for cross-discipline analysis
- [ ] `src/dynamic-agents/writer.ts` -- Topic detection, prompt, and analysis output writer
- [ ] `src/dynamic-agents/writer.test.ts` -- Writer tests
- [ ] `src/dynamic-agents/index.ts` -- Barrel exports
- [ ] `.claude/agents/dynamic-agent-coordinator.md` -- Coordinator agent prompt

## Sources

### Primary (HIGH confidence)

- Project codebase: `.claude/agents/methodology-analyst.md`, `literature-analyst.md`, `logic-analyst.md`, `overlap-analyst.md` -- Established subagent prompt patterns with frontmatter, input/output format, quality standards, and module reference sections. Directly inspected.
- Project codebase: `src/analysis/types.ts`, `src/analysis/writer.ts` -- Established patterns for analysis types (zod schemas, BaseFinding, dual-output writer). Directly inspected.
- Project codebase: `src/analysis/index.ts` -- Barrel export pattern. Directly inspected.
- Project codebase: `skills/prepare/SKILL.md` -- Orchestrator pattern for dispatching subagents via context:fork. Directly inspected.
- Project codebase: `src/pipeline/status.ts` -- File-existence-based status tracking pattern. Directly inspected.
- Project codebase: `src/config/defaults.ts` -- DEFENCE_DIR, DEFENCE_DIRS, DEFAULT_STATUS patterns. Directly inspected.

### Secondary (MEDIUM confidence)

- Phase 4 Research (`.planning/phases/04-thesis-analysis/04-RESEARCH.md`) -- Established patterns for analysis agent architecture, finding schemas, and prompt structure. Directly inspected.
- Project STATE.md decisions -- Confirmed analysis agents follow opponent-researcher.md prompt structure, use context:fork for dispatch, run serially for context safety. Directly inspected.

### Tertiary (LOW confidence)

- Optimal number of dynamic agents per thesis -- Based on general LLM context management experience; exact threshold needs testing with real thesis data. The cap of 5 is a reasonable starting point.
- Template coverage adequacy -- Three templates (methodology-deep-dive, theoretical-framework, interdisciplinary) are hypothesized to cover most specialization patterns. Edge cases (e.g., computational/simulation-heavy theses) may need additional templates.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- No new dependencies; uses existing project libraries (zod, vitest) and Claude Code subagent architecture
- Architecture: HIGH -- Follows established patterns from Phases 2-6 (dual output, barrel exports, subagent prompts, file-based communication, status tracking, context:fork dispatch)
- Types/schemas: HIGH -- DynamicFinding extends BaseFinding using the same discriminated union pattern as MethodologyFinding, LiteratureFinding, LogicFinding
- Templates: MEDIUM -- Template structure follows existing agent prompts; effectiveness depends on iterative tuning with real theses
- Topic detection: MEDIUM -- Detection criteria are well-defined but actual detection quality depends on LLM judgment; the utility code provides inputs but the LLM coordinator makes decisions
- Pitfalls: HIGH -- Based on direct analysis of project architecture and established patterns from Phases 4-6

**Research date:** 2026-03-18
**Valid until:** 2026-04-18 (stable domain; subagent architecture is mature)
