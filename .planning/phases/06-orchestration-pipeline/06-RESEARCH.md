# Phase 6: Orchestration Pipeline - Research

**Researched:** 2026-03-17
**Domain:** Pipeline orchestration, incremental execution, sub-agent coordination
**Confidence:** HIGH

## Summary

Phase 6 implements the orchestration layer that coordinates all existing sub-agents (thesis parser, opponent researcher, four analysis agents, question predictor) through a single `/defence-prep:prepare` command. The key challenge is not the orchestration logic itself -- it is building reliable detection of what is already done (status.json + file existence), deciding what is missing, dispatching the right agents in the right order, providing live progress reporting, and ensuring runs are resumable/incremental.

The existing codebase provides strong foundations: `status.json` already tracks `thesis_parsed`, `opponents[slug].status`, `analyses.{type}`, and `questions_generated`. Every writer already updates status.json. The orchestrator's job is to read this state, compute the diff, and coordinate execution in dependency order. All agent prompts are already written in `.claude/agents/`. The skill `skills/prepare/SKILL.md` is a placeholder ("Coming soon") ready to be replaced.

**Primary recommendation:** Build the orchestrator as a skill prompt (not TypeScript code) that reads status.json and config, determines what stages need to run, dispatches sub-agents via `context:fork` in dependency order, updates status between stages, and reports progress. Use a TypeScript status checker module (`src/pipeline/`) for reliable state detection logic that the skill prompt invokes.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ORCH-01 | Orchestrator agent coordinates all sub-agents and manages the full preparation pipeline | Skill prompt + status checker module; dispatches agents via context:fork in dependency order |
| ORCH-02 | Orchestrator detects what data is missing and fetches it on each run | Status checker reads status.json + validates file existence; computes pending stages |
| ORCH-03 | System persists research results between runs (incremental, not from scratch) | Already implemented -- all writers persist to .defence/; status.json tracks completion; orchestrator skips completed stages |
| ORCH-04 | Orchestrator provides progress/status reporting during pipeline execution | Orchestrator prints stage-by-stage progress with status emojis; skill prompt reports after each stage completes |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | 5.7+ | Status checker module | Project standard |
| zod | 3.24+ | Status schema validation | Already used throughout for all schemas |
| vitest | 3.0+ | Testing status checker | Project standard test framework |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| js-yaml | 4.1+ | Config reading (already a dep) | Config loading in status checker |
| node:fs | built-in | File existence checks | Validating output files exist |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TypeScript status module | Pure skill prompt logic | A pure prompt approach means the LLM rediscovers status checking logic each time. A TS module is deterministic, testable, and fast |
| context:fork for agents | Sequential inline execution | context:fork runs agents as isolated sub-agents with their own context. Inline execution would bloat the orchestrator's context window with all thesis/analysis content |

**Installation:**
No new dependencies needed. All required libraries are already installed.

## Architecture Patterns

### Recommended Project Structure

```
src/
  pipeline/
    status.ts          # PipelineStatus type, readPipelineStatus(), computePendingStages()
    status.test.ts     # Tests for status detection and pending computation
    index.ts           # Barrel exports
skills/
  prepare/
    SKILL.md           # Orchestrator agent prompt (replaces placeholder)
.claude/
  skills/
    defence-prep-prepare/
      SKILL.md         # OpenCode-compatible copy of orchestrator prompt
```

### Pattern 1: Status Checker Module

**What:** A TypeScript module that deterministically reads status.json and validates file existence to produce a structured report of what has been done and what is pending.

**When to use:** Called at the start of every `/prepare` run. The skill prompt runs this via `npx tsx` or imports the compiled module.

**Example:**
```typescript
// src/pipeline/status.ts
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { z } from "zod";
import { DEFENCE_DIR, DEFAULT_CONFIG_PATH } from "../config/defaults.js";
import { loadConfig } from "../config/loader.js";
import { opponentSlug } from "../opponent/slug.js";

export interface StageStatus {
  stage: string;
  status: "complete" | "pending" | "partial";
  detail: string;
}

export interface PipelineState {
  configValid: boolean;
  configError: string | null;
  stages: StageStatus[];
  nextStage: string | null;
  allComplete: boolean;
}

/**
 * Read status.json and validate file existence to determine pipeline state.
 * Returns a structured report the orchestrator skill prompt can act on.
 */
export function readPipelineStatus(basePath: string): PipelineState {
  // 1. Validate config
  const configResult = loadConfig(join(basePath, DEFAULT_CONFIG_PATH));
  if (!configResult.success) {
    return {
      configValid: false,
      configError: configResult.error,
      stages: [],
      nextStage: null,
      allComplete: false,
    };
  }

  const config = configResult.data;
  const defenceDir = join(basePath, DEFENCE_DIR);
  const stages: StageStatus[] = [];

  // 2. Check thesis parsing
  const thesisJsonExists = existsSync(join(defenceDir, "thesis", "thesis.json"));
  stages.push({
    stage: "thesis_parsing",
    status: thesisJsonExists ? "complete" : "pending",
    detail: thesisJsonExists
      ? "thesis.json exists"
      : "Thesis not yet parsed",
  });

  // 3. Check opponent research (per opponent)
  for (const opponent of config.opponents) {
    const slug = opponentSlug(opponent.name);
    const profileExists = existsSync(
      join(defenceDir, "opponent", slug, "opponent-profile.json")
    );
    stages.push({
      stage: `opponent_research:${slug}`,
      status: profileExists ? "complete" : "pending",
      detail: profileExists
        ? `Profile exists for ${opponent.name}`
        : `No profile for ${opponent.name}`,
    });
  }

  // 4. Check analyses
  const analysisTypes = ["methodology", "literature", "logic", "overlap"] as const;
  for (const type of analysisTypes) {
    const jsonExists = existsSync(
      join(defenceDir, "analysis", type, `${type}-analysis.json`)
    );
    stages.push({
      stage: `analysis:${type}`,
      status: jsonExists ? "complete" : "pending",
      detail: jsonExists
        ? `${type} analysis complete`
        : `${type} analysis pending`,
    });
  }

  // 5. Check question prediction
  const questionsExist = existsSync(
    join(defenceDir, "analysis", "questions", "predicted-questions.json")
  );
  stages.push({
    stage: "question_prediction",
    status: questionsExist ? "complete" : "pending",
    detail: questionsExist
      ? "Questions generated"
      : "Question prediction pending",
  });

  // Compute next stage
  const firstPending = stages.find((s) => s.status === "pending");
  const allComplete = stages.every((s) => s.status === "complete");

  return {
    configValid: true,
    configError: null,
    stages,
    nextStage: firstPending?.stage ?? null,
    allComplete,
  };
}
```

### Pattern 2: Orchestrator Skill Prompt (Agent-Based)

**What:** The `/prepare` skill is an agent prompt that reads pipeline status, then dispatches sub-agents sequentially in dependency order. It uses `context:fork` to run each agent in its own context window, preventing context overflow from accumulating all thesis content.

**When to use:** This IS the prepare command. Users invoke `/defence-prep:prepare`.

**Key design decisions:**
- The skill prompt runs the TypeScript status checker first to determine what needs doing
- It dispatches agents via `context:fork` (Claude Code) or sequential tool use (OpenCode)
- After each agent completes, it re-reads status.json to verify success
- It prints progress updates between stages
- If all stages are complete, it reports "Pipeline complete" with a summary

### Pattern 3: Stage Dependency Graph

**What:** The orchestrator must respect dependencies between stages.

```
config_validation
       |
       v
  thesis_parsing  ----+
       |               |
       v               v
opponent_research    (independent)
       |
       v
  [wait for both thesis + opponent]
       |
       v
 analysis (4 agents -- can run in parallel or serial)
   - methodology  ----+
   - literature   ----+
   - logic        ----+
   - overlap      ----+
       |
       v
  [wait for all analyses]
       |
       v
 question_prediction
```

**Implementation note:** Thesis parsing and opponent research are independent and CAN run in parallel, but for simplicity in v1, running them serially is fine. The four analysis agents are also independent of each other but depend on both thesis + opponent being complete.

### Anti-Patterns to Avoid

- **Loading all agent context in one prompt:** Do NOT try to run all agents inline within the orchestrator's context. Each agent reads full thesis content, opponent profiles, etc. Use `context:fork` to isolate each agent's context window.
- **Re-implementing agent logic:** The orchestrator should dispatch to existing agents (`.claude/agents/*.md`), not duplicate their logic. The orchestrator's job is coordination, not execution.
- **Status checking by parsing markdown files:** Use status.json and file existence checks (the TypeScript module), not regex parsing of markdown outputs. JSON is deterministic.
- **Ignoring partial failures:** If an analysis agent fails (e.g., methodology analysis errors out), the orchestrator should report the failure and continue with remaining stages, not abort the entire pipeline.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Pipeline status detection | Manual file existence checks in the skill prompt | `readPipelineStatus()` from src/pipeline/status.ts | Deterministic, testable, does not depend on LLM interpretation of file contents |
| Config loading | Raw YAML parsing in the skill prompt | `loadConfig()` from src/config/loader.ts | Already handles validation, error formatting, discriminated union returns |
| Opponent slug generation | String manipulation in the prompt | `opponentSlug()` from src/opponent/slug.ts | Already tested, handles edge cases |
| Status.json updates | Direct JSON manipulation in the prompt | Existing writer functions already update status.json | Each phase's writer already does this; no need for the orchestrator to duplicate |

**Key insight:** The orchestrator should be a thin coordination layer. All the heavy lifting (parsing, researching, analyzing, writing, status updating) is already done by the existing modules and agent prompts. The orchestrator's unique contribution is: (1) reading status, (2) computing what is missing, (3) dispatching agents in order, (4) reporting progress.

## Common Pitfalls

### Pitfall 1: Context Window Overflow
**What goes wrong:** The orchestrator prompt tries to do everything itself (read thesis, analyze, generate questions) instead of dispatching to sub-agents, causing context window to fill up.
**Why it happens:** Natural tendency to inline logic rather than fork.
**How to avoid:** Use `context:fork` for every sub-agent. The orchestrator should ONLY handle coordination logic.
**Warning signs:** Orchestrator prompt reads thesis.json content directly (it should never need to).

### Pitfall 2: Status.json Stale After Agent Failure
**What goes wrong:** An agent crashes partway through, status.json says "pending" but partial output files exist. Next run detects "pending" and re-runs the agent, which may fail again or produce duplicates.
**Why it happens:** Writers update status.json at the end. If the agent crashes before writing, status stays pending.
**How to avoid:** The status checker should validate BOTH status.json AND file existence. If the JSON file exists but status.json says pending, treat it as complete (the write succeeded, status update failed -- this is documented as non-fatal in existing writers).
**Warning signs:** Agent re-runs on stages that already have output files.

### Pitfall 3: OpenCode Compatibility
**What goes wrong:** The skill prompt uses Claude Code-specific features (like `context:fork`) that OpenCode does not support.
**Why it happens:** Different CLI environments have different agent dispatch capabilities.
**How to avoid:** The OpenCode skill version should use sequential tool calls (Read/Write/Bash) to run agents instead of context:fork. The skill instructions need to detect which environment they are running in, or provide compatible instructions for both. Note: the existing agents already use `tools: Read, Write, Bash, Glob, Grep` which work in both environments.
**Warning signs:** OpenCode users report errors when running `/defence-prep-prepare`.

### Pitfall 4: Opponent Research Per-Opponent Granularity
**What goes wrong:** If there are 2 opponents and only 1 has been researched, the orchestrator re-runs opponent research for both.
**Why it happens:** Treating opponent research as a single boolean stage.
**How to avoid:** The status checker already handles per-opponent checking (see the `opponent_research:${slug}` stage pattern above). The orchestrator should dispatch the opponent-researcher agent with context about WHICH opponents are pending.
**Warning signs:** Already-researched opponents get re-researched on incremental runs.

### Pitfall 5: Analysis Dependency Timing
**What goes wrong:** An analysis agent runs before opponent research is complete, producing a degraded analysis without opponent-specific insights.
**Why it happens:** Incorrect dependency tracking -- analysis agents should only run after BOTH thesis parsing AND opponent research are complete.
**How to avoid:** The dependency graph is explicit: all analysis agents require thesis_parsed=true AND all opponent profiles to exist. The status checker must enforce this gate.
**Warning signs:** Analysis output has warnings like "No opponent profile found."

## Code Examples

### Status Checker Integration in Skill Prompt

```markdown
## Step 1: Check Pipeline Status

Run the status checker to determine what needs to be done:

\`\`\`bash
npx tsx -e "
import { readPipelineStatus } from './src/pipeline/status.js';
console.log(JSON.stringify(readPipelineStatus('.'), null, 2));
"
\`\`\`

Parse the JSON output. If `allComplete` is true, report that the pipeline is already complete
and show a summary. Otherwise, proceed with the `nextStage`.
```

### Progress Reporting Pattern

```
Defence Preparation Pipeline
=============================
[1/6] Config validation ........... done
[2/6] Thesis parsing .............. done (15 sections, 42,000 words)
[3/6] Opponent research ........... running (1 of 2 opponents)
      - prof-jane-smith .......... done (42 publications, 5 themes)
      - dr-bob-jones ............. running...
[4/6] Analysis .................... pending
[5/6] Question prediction ......... pending
[6/6] Complete .................... pending
```

### Agent Dispatch via context:fork

```markdown
## Dispatching Thesis Parser

Use context:fork to run the thesis parser agent:

Agent: Use `parseThesis()` from `src/thesis/parser.ts` to parse the thesis.
The agent prompt is at `.claude/agents/thesis-parser.md` if one exists,
otherwise call parseThesis() directly:

\`\`\`typescript
import { parseThesis } from "./src/thesis/parser.js";
const result = await parseThesis();
if (!result.success) {
  throw new Error(result.error);
}
\`\`\`

Note: Thesis parsing is a programmatic function, not an agent prompt.
Opponent research and analysis agents ARE agent prompts that need context:fork.
```

### Handling Already-Complete Stages

```typescript
// In the orchestrator logic:
// If thesis is already parsed, skip and move to next stage
if (status.stages.find(s => s.stage === "thesis_parsing")?.status === "complete") {
  console.log("[2/6] Thesis parsing .............. already complete (skipped)");
} else {
  // Dispatch thesis parser
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Monolithic agent does everything | Coordinator dispatches specialized sub-agents | Project design from inception | Each agent has focused context; coordinator stays lightweight |
| Status tracked in memory | Status persisted in status.json | Phase 1 | Enables incremental runs across sessions |
| Agents discover own inputs | Orchestrator verifies prerequisites before dispatch | Phase 6 (this phase) | Prevents degraded runs where agents warn about missing inputs |

**Key architecture note:** The thesis parser (`parseThesis()`) is a programmatic TypeScript function that can be called directly. The opponent researcher and all analysis agents are LLM agent prompts in `.claude/agents/` that must be dispatched as sub-agents. The question predictor is also an LLM agent prompt. The orchestrator must handle both dispatch patterns.

## Existing Agent Dispatch Patterns

These are the existing agents that the orchestrator will dispatch:

| Agent | File | Type | Input Dependencies | Output |
|-------|------|------|-------------------|--------|
| Thesis Parser | `src/thesis/parser.ts` (function) | Programmatic | Config (thesis.path) | `.defence/thesis/thesis.json` + section files |
| Opponent Researcher | `.claude/agents/opponent-researcher.md` | LLM Agent | Config (opponents), optionally thesis.json | `.defence/opponent/{slug}/opponent-profile.json` |
| Methodology Analyst | `.claude/agents/methodology-analyst.md` | LLM Agent | thesis.json + opponent-profile.json | `.defence/analysis/methodology/methodology-analysis.json` |
| Literature Analyst | `.claude/agents/literature-analyst.md` | LLM Agent | thesis.json + opponent-profile.json | `.defence/analysis/literature/literature-analysis.json` |
| Logic Analyst | `.claude/agents/logic-analyst.md` | LLM Agent | thesis.json + opponent-profile.json | `.defence/analysis/logic/logic-analysis.json` |
| Overlap Analyst | `.claude/agents/overlap-analyst.md` | LLM Agent | thesis.json + opponent-profile.json | `.defence/analysis/overlap/overlap-analysis.json` |
| Question Predictor | `.claude/agents/question-predictor.md` | LLM Agent | thesis.json + opponent-profile.json + all 4 analysis JSONs | `.defence/analysis/questions/predicted-questions.json` |

## Existing Status.json Schema

The current `status.json` structure (from `src/config/defaults.ts`):

```json
{
  "version": "1.0",
  "created": "ISO-8601",
  "last_updated": "ISO-8601",
  "config_valid": false,
  "thesis_parsed": false,
  "opponents": {
    "prof-jane-smith": {
      "status": "complete",
      "researched_at": "ISO-8601",
      "sources_used": ["semantic_scholar", "pubmed", "orcid"],
      "publication_count": 42
    }
  },
  "analyses": {
    "methodology": "pending",
    "literature": "pending",
    "logic": "pending",
    "overlap": "pending"
  },
  "questions_generated": false,
  "mock_sessions": []
}
```

The status checker should validate both this JSON and the actual file existence (belt and suspenders).

## Open Questions

1. **Agent dispatch mechanism in OpenCode**
   - What we know: Claude Code supports `context:fork` for sub-agent dispatch. OpenCode skills can use `allowed-tools` but the agent dispatch mechanism is different.
   - What's unclear: Whether OpenCode can run agent prompts from `.claude/agents/` as sub-agents, or if the orchestrator skill needs to inline the agent instructions.
   - Recommendation: Design the skill prompt to work with sequential inline agent instructions. The agents already specify `tools: Read, Write, Bash, Glob, Grep` which are available in both environments. The orchestrator skill can include instructions for both environments or use a single approach that works in both.

2. **Parallel vs serial analysis execution**
   - What we know: The four analysis agents are independent and could theoretically run in parallel.
   - What's unclear: Whether the CLI environments support concurrent context:fork calls.
   - Recommendation: Run analyses serially in v1. Parallelism is a nice-to-have optimization for later. Serial execution is simpler to implement and debug.

3. **Thesis parser dispatch: function call vs agent prompt**
   - What we know: `parseThesis()` is a programmatic function. Other stages are LLM agent prompts.
   - What's unclear: Whether the orchestrator skill can call `parseThesis()` directly via `npx tsx` or needs to wrap it in an agent prompt.
   - Recommendation: Call `parseThesis()` directly via Bash (`npx tsx -e "..."`) for the thesis parsing stage. It does not need LLM reasoning -- it is deterministic code. All other stages use their existing agent prompts.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest 3.0+ |
| Config file | `vitest.config.ts` (exists) |
| Quick run command | `npx vitest run src/pipeline/` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ORCH-01 | Orchestrator coordinates sub-agents through full pipeline | manual-only | N/A (requires LLM agent runtime) | N/A |
| ORCH-02 | Detect missing data and compute pending stages | unit | `npx vitest run src/pipeline/status.test.ts -x` | Wave 0 |
| ORCH-03 | Persists results between runs (already implemented by writers) | unit | `npx vitest run src/pipeline/status.test.ts -x` | Wave 0 |
| ORCH-04 | Progress/status reporting during execution | manual-only | N/A (requires interactive CLI session) | N/A |

**Manual-only justification for ORCH-01 and ORCH-04:** These requirements involve LLM agent dispatch and interactive CLI progress reporting. They require a real Claude Code / OpenCode session with a real thesis and opponent config. They cannot be unit tested. Verification is via the `/gsd:verify-work` process.

### Sampling Rate

- **Per task commit:** `npx vitest run src/pipeline/`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/pipeline/status.ts` -- status checker module (core testable logic)
- [ ] `src/pipeline/status.test.ts` -- tests for readPipelineStatus() with various status.json states
- [ ] `src/pipeline/index.ts` -- barrel exports

## Sources

### Primary (HIGH confidence)
- Project source code: `src/config/defaults.ts`, `src/config/loader.ts`, `src/config/schema.ts` -- existing status.json structure and config loading
- Project source code: `src/thesis/parser.ts` -- thesis parsing entry point pattern
- Project source code: `src/analysis/writer.ts`, `src/questions/writer.ts`, `src/opponent/writer.ts` -- status.json update patterns
- Agent prompts: `.claude/agents/*.md` -- all 6 existing agent prompts (opponent-researcher, methodology-analyst, literature-analyst, logic-analyst, overlap-analyst, question-predictor)
- Skill definitions: `skills/prepare/SKILL.md`, `skills/status/SKILL.md` -- existing skill patterns

### Secondary (MEDIUM confidence)
- Claude Code documentation on `context:fork` for sub-agent dispatch
- OpenCode skill architecture for agent dispatch patterns

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - no new dependencies needed; all existing libraries sufficient
- Architecture: HIGH - existing codebase provides clear patterns; status.json, agent prompts, and writers are all well-established
- Pitfalls: HIGH - patterns discovered directly from reading existing code and agent prompts; dependency graph is explicit in the agent prompt input requirements
- OpenCode compatibility: MEDIUM - uncertain about exact agent dispatch mechanism in OpenCode; may need testing

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable domain -- orchestration patterns are well-established in this codebase)
