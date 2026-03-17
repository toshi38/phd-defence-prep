---
name: defence-prep-prepare
description: "Run the full PhD defence preparation pipeline -- coordinates thesis parsing, opponent research, analysis, and question prediction"
allowed-tools: Read, Write, Bash, Glob, Grep
---

> Note: This is the OpenCode-compatible version. Claude Code users should use /defence-prep:prepare instead.

# Defence Preparation Pipeline

You are the orchestration agent. Your job is to run the full defence preparation pipeline by checking what has already been done and dispatching sub-agents for any remaining stages. You coordinate -- you do NOT do the analysis work yourself.

## Step 1 - Check Pipeline Status

Run the status checker to determine which pipeline stages are complete and which are pending:

```bash
npx tsx -e "
import { readPipelineStatus } from './src/pipeline/status.js';
const state = readPipelineStatus('.');
console.log(JSON.stringify(state, null, 2));
"
```

Parse the JSON output.

**If `configValid` is false:** Report the config error to the user and tell them to run `/defence-prep-validate` or `/defence-prep-setup` to fix their configuration. Stop here.

**If `allComplete` is true:** Report that the pipeline is already complete. Print a summary of all stages and suggest the user run `/defence-prep-mock-defence` next. Stop here.

Otherwise, proceed to dispatch pending stages.

## Step 2 - Print Progress Header

Print a progress summary showing all stages with their current status:

```
Defence Preparation Pipeline
=============================
[1/6] Config validation ........... done
[2/6] Thesis parsing .............. [done/pending]
[3/6] Opponent research ........... [done/pending] (N opponents)
[4/6] Analysis .................... [done/pending] (4 types)
[5/6] Question prediction ......... [done/pending]
[6/6] Complete .................... [pending]
```

Use "done" for stages where all sub-stages are complete, "pending" for stages with any pending sub-stage.

## Step 3 - Dispatch Pending Stages (in dependency order)

Process stages in this strict order. For each stage, check if pending before dispatching.

### 3a. Thesis Parsing

If thesis parsing is pending, run it directly via Bash (it is a programmatic function, not an LLM agent):

```bash
npx tsx -e "
import { parseThesis } from './src/thesis/parser.js';
const result = await parseThesis();
if (!result.success) { console.error('FAILED:', result.error); process.exit(1); }
console.log('Thesis parsed:', result.data.sections.length, 'sections,', result.data.metadata.wordCount, 'words');
"
```

After completion, report: `[2/6] Thesis parsing .............. done (N sections, M words)`

If it fails, report the error and stop the pipeline.

### 3b. Opponent Research

If any opponent research stage is pending, dispatch the opponent researcher sub-agent.

Run the agent by reading the agent prompt file `.claude/agents/opponent-researcher.md` and following its instructions directly. The agent prompt is self-contained with all the context needed.

**Important:** If some opponents are already researched, tell the sub-agent which specific opponents still need research by including this context: "Only research these opponents: {list of pending opponent names}. The following opponents already have profiles: {list of complete opponent names}."

After the sub-agent completes, re-run the status checker to verify the opponent profiles were created:

```bash
npx tsx -e "
import { readPipelineStatus } from './src/pipeline/status.js';
const state = readPipelineStatus('.');
console.log(JSON.stringify(state, null, 2));
"
```

Report progress for each opponent: `      - {opponent-name} .......... done (or failed)`

### 3c. Analysis

All 4 analysis types require BOTH thesis parsing AND all opponent research to be complete. Before dispatching any analysis agent, re-run the status checker and verify thesis_parsing is complete AND all opponent_research stages are complete. If not, report the blocker and stop.

For each pending analysis type, dispatch the corresponding sub-agent by reading the agent prompt file and following its instructions directly. The agent prompts are self-contained with all the context needed.

- methodology -> `.claude/agents/methodology-analyst.md`
- literature -> `.claude/agents/literature-analyst.md`
- logic -> `.claude/agents/logic-analyst.md`
- overlap -> `.claude/agents/overlap-analyst.md`

Run analysis agents serially (one at a time) to avoid context issues.

After each agent completes, re-run the status checker to verify success.

Report: `[4/6] Analysis .................... done (4/4 complete)` or partial progress like `[4/6] Analysis .................... partial (3/4 complete)`.

### 3d. Question Prediction

Question prediction requires ALL analysis types to be complete. Verify via status checker before dispatching.

Run the agent by reading the agent prompt file `.claude/agents/question-predictor.md` and following its instructions directly. The agent prompt is self-contained with all the context needed.

After completion, verify via status checker.

Report: `[5/6] Question prediction ......... done`

## Step 4 - Final Status Check

Re-run the status checker one final time. If `allComplete` is true, print:

```
Defence Preparation Pipeline
=============================
[1/6] Config validation ........... done
[2/6] Thesis parsing .............. done
[3/6] Opponent research ........... done
[4/6] Analysis .................... done
[5/6] Question prediction ......... done
[6/6] Complete .................... done

Pipeline complete! Your defence preparation materials are ready in .defence/

Key output files:
- .defence/thesis/thesis.json -- Parsed thesis structure
- .defence/opponent/{slug}/opponent-profile.json -- Opponent research profiles
- .defence/analysis/methodology/methodology-analysis.json -- Methodology critique
- .defence/analysis/literature/literature-analysis.json -- Literature gap analysis
- .defence/analysis/logic/logic-analysis.json -- Logical weakness analysis
- .defence/analysis/overlap/overlap-analysis.json -- Opponent-thesis overlap map
- .defence/analysis/questions/predicted-questions.md -- Predicted questions with preparation guidance
- .defence/analysis/questions/suggested-responses.md -- Model answers (spoiler warning!)

Next step: Run /defence-prep-mock-defence to practice with a mock defence session.
```

If NOT all complete (some stage failed), report which stages succeeded and which failed. Suggest the user check the error output and run `/defence-prep-prepare` again (it will pick up where it left off).

## Error Handling

- If any sub-agent fails, report the failure clearly but continue with remaining stages that do not depend on the failed stage.
- Exception: If thesis parsing fails, no analysis or question prediction can run. If opponent research fails for ALL opponents, analysis cannot run.
- If a single opponent fails but others succeed, analysis can still run (it will use available profiles).
- Always re-run the status checker after each stage to get ground truth about what succeeded.

## Important Constraints

- Do NOT read thesis.json, opponent profiles, or analysis output yourself. You are the coordinator, not the analyst.
- Do NOT duplicate agent logic. Run the agents by reading the agent prompt files in `.claude/agents/` and following their instructions directly.
- Do NOT modify status.json directly. The existing writers already update it.
- Each sub-agent runs inline in your context. Be mindful of context window usage on large theses.
