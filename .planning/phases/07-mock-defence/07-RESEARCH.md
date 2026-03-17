# Phase 7: Mock Defence - Research

**Researched:** 2026-03-17
**Domain:** Interactive LLM skill prompts, session state management, conversational evaluation, markdown output generation
**Confidence:** HIGH

## Summary

Phase 7 implements the mock defence feature -- the primary user-facing interaction of the entire system. Unlike previous phases that produced TypeScript code modules (parsers, writers, types), this phase is primarily about **skill prompt engineering** with supporting TypeScript utilities. The mock defence skill must orchestrate an interactive Q&A loop where Claude acts as an examiner calibrated to the opponent's profile, evaluates candidate answers along four dimensions, generates adaptive follow-ups, and produces session output files (transcript, summary, report card, cumulative progress).

The project already has well-established patterns for skill prompts (see `skills/prepare/SKILL.md` as the reference orchestrator prompt and `skills/setup/SKILL.md` as the reference interactive skill). The mock defence skill is unique in combining both: it is interactive (like setup, using `AskUserQuestion`) and reads upstream pipeline data (like prepare). The primary engineering challenge is designing a skill prompt that manages multi-turn conversational state within a single Claude session while producing well-structured output files.

**Primary recommendation:** Build a mock defence skill prompt that manages session state via JSON files in `.defence/mock-sessions/`, uses `npx tsx -e` inline scripts for data loading (matching the prepare skill pattern), and relies on Claude's conversational capability for evaluation and follow-up generation. Supporting TypeScript modules provide session state types/schemas, file I/O utilities, and markdown formatters -- keeping the skill prompt focused on conversational logic.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Session flow and pacing:**
- Questions ordered by likelihood: very_likely first, then likely, then possible -- mirrors real defence pressure
- Configurable question count: user can specify how many questions (e.g., 5, 10), defaulting to top 10 by likelihood. User can always request more during the session
- Skip and revisit: candidate can say "skip" to move to the next question. Skipped questions are queued for a second pass at the end of the session
- Skipped questions are also saved to a dedicated markdown file so the user can study them later outside of a session
- Resume support: session state saved to `.defence/mock-sessions/` so the user can resume an interrupted session with `/mock-defence`
- When a pending session exists, offer choice: "Resume session from Q5/10, or start fresh?" -- candidate controls whether to continue or restart

**Answer evaluation style:**
- Supportive coach tone: constructive and encouraging. Points out gaps but frames feedback as preparation guidance ("Good start, but also consider...")
- Qualitative feedback only: no scores or numerical ratings. Defence prep is about readiness, not grades
- Four evaluation dimensions per answer (from MOCK-03): completeness, accuracy, specificity, and self-awareness
- After evaluating, offer to show the Phase 5 suggested response: "Want to see the model answer?" -- preserves spoiler-free flow
- "Move on" escape: if the candidate wants to move past follow-ups, say "move on" and the area is recorded in the report card for future study

**Examiner persona:**
- Calibrated to opponent: questions framed from the opponent's research perspective, referencing their publications naturally ("In my 2019 paper on X, we found Y -- how does your approach in Section 3.2 account for that?")
- Uses `opponentPublications` and `opponentAngle` from predicted questions to inform question framing
- Adaptive follow-ups: depth depends on answer quality. If the answer is clearly incomplete or raises new threads, ask follow-ups. If the answer is solid, move on. No fixed follow-up limit -- the system reads the room
- Only asks questions from the Phase 5 predicted set -- no curveball or on-the-fly questions
- Follow-up questions still calibrated to opponent's perspective and research interests

**Session output and summary:**
- Three files per session in timestamped folders: `mock-sessions/2026-03-17-01/`
  - `transcript.md` -- Full Q&A transcript (question, candidate answer, evaluation, follow-ups)
  - `summary.md` -- End-of-session summary with strong areas, weak areas, and recommended study focus
  - `report-card.md` -- Skipped questions and "moved on" areas for future study
- Cumulative progress tracking: `mock-sessions/progress.md` at top level aggregates across sessions -- which questions have been practiced, improvement trends, remaining gaps
- Session state for resume: enough state saved to reconstruct where the candidate left off (current question index, answered question IDs, skipped queue)

### Claude's Discretion
- Exact transcript markdown format and structure
- How session state is serialized for resume (JSON in the session folder or similar)
- How cumulative progress.md is structured and updated
- Exact wording of the examiner persona introduction at session start
- How follow-up questions are generated from the evaluation context
- README documentation structure for the mock defence section
- How the report card markdown is formatted
- Whether to show a brief session header/intro before the first question

### Deferred Ideas (OUT OF SCOPE)
- Difficulty progression (ADV-02) -- start easy, escalate. Captured in v2 requirements but not in this phase
- Curveball/surprise questions generated on-the-fly -- decided against for v1, stick to predicted set
- Adjustable tone (supportive vs tough examiner) -- v2 enhancement, v1 is supportive coach only
- Defence day quick reference printable summary (ADV-01) -- separate v2 feature
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| MOCK-01 | User can start an interactive mock defence session via `/mock-defence` skill | Skill prompt design (setup skill as reference for interactive skills), pipeline prereq check via `readPipelineStatus()`, session folder creation with timestamped naming |
| MOCK-02 | System asks predicted questions and accepts free-form candidate answers | Data loading pattern from predicted-questions.json, likelihood ordering (existing `groupByLikelihood` pattern in writer.ts), `AskUserQuestion` for candidate input |
| MOCK-03 | System evaluates answers for completeness, accuracy, specificity, and self-awareness | Evaluation prompt template within skill, qualitative feedback only (locked decision), supportive coach tone |
| MOCK-04 | System generates follow-up questions when answers are incomplete or raise new threads | Adaptive follow-up logic in skill prompt, opponent-calibrated framing using `opponentAngle` and `opponentPublications` fields |
| MOCK-05 | System calibrates questioning style based on opponent's research profile (examiner persona) | Opponent profile loading from `.defence/opponent/{slug}/opponent-profile.json`, persona construction using researchThemes and publications |
| MOCK-06 | System provides session summary with strong areas, weak areas, and recommended study focus | Session output writer for transcript.md, summary.md, report-card.md; cumulative progress.md updater |
| DOCS-02 | README documents every user-facing action with examples | README update adding mock defence section with examples for starting, resuming, and interpreting output |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zod | ^3.24.0 | Session state schema validation | Already used throughout project for all data validation |
| Node.js fs | built-in | Session file I/O | Already used in all writers (writeFileSync, readFileSync, mkdirSync, existsSync) |
| Node.js path | built-in | Path construction | Already used in all modules |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | ^3.0.0 | Unit tests for session types, writer, and formatters | Testing new TypeScript modules |

### No New Dependencies Needed

This phase does NOT require any new npm packages. The mock defence is primarily a **skill prompt** (markdown instructions for Claude) with supporting TypeScript utilities for file I/O and type validation. All required libraries are already installed.

## Architecture Patterns

### Recommended Project Structure

```
skills/
  mock-defence/
    SKILL.md              # Full mock defence skill prompt (replace placeholder)
.claude/
  skills/
    defence-prep-mock-defence/
      SKILL.md            # OpenCode copy (replace placeholder)
src/
  mock-defence/
    types.ts              # SessionState, SessionConfig, EvaluationResult schemas
    types.test.ts         # Schema validation tests
    session.ts            # createSession, loadSession, saveSessionState, resolveSessionFolder
    session.test.ts       # Session state management tests
    writer.ts             # writeTranscript, writeSummary, writeReportCard, updateProgress
    writer.test.ts        # Output formatter tests
    index.ts              # Barrel exports
```

### Pattern 1: Skill Prompt as Orchestrator (Established)

**What:** The mock defence skill prompt contains all conversational logic, evaluation rubrics, and persona instructions. It uses `npx tsx -e` inline scripts for programmatic operations (data loading, state management, file writing).

**When to use:** This is the established pattern from `skills/prepare/SKILL.md` -- the skill prompt coordinates, TypeScript modules do the data work.

**Example (from prepare skill):**
```typescript
// Skill prompt instructs Claude to run this for data loading:
npx tsx -e "
import { readPipelineStatus } from './src/pipeline/status.js';
const state = readPipelineStatus('.');
console.log(JSON.stringify(state, null, 2));
"
```

The mock defence skill follows the same pattern for loading questions, opponent profiles, and managing session state.

### Pattern 2: Interactive Skill with AskUserQuestion (Established)

**What:** The setup skill demonstrates how interactive skills work in this project: use `AskUserQuestion` tool for collecting user input, maintain conversational flow, and write intermediate state to survive context compaction.

**When to use:** The mock defence is fundamentally an interactive skill. It asks questions, receives answers, evaluates them, and loops.

**Key adaptation:** Unlike setup (which collects config fields), mock defence has a structured Q&A loop with evaluation between each question. The skill prompt must define the loop structure clearly.

### Pattern 3: Dual-Purpose Skill (Claude Code + OpenCode)

**What:** Every skill exists in two locations: `skills/{name}/SKILL.md` (Claude Code plugin) and `.claude/skills/defence-prep-{name}/SKILL.md` (OpenCode). Both must be kept in sync.

**When to use:** Always. This is a project invariant established in Phase 1.

### Pattern 4: Session State as JSON File

**What:** Session state is serialized as a JSON file in the session folder. This enables resume functionality across Claude sessions. The state file contains minimal data: current question index, answered question IDs, skipped queue, and session metadata.

**When to use:** Written after each question interaction so the session can be resumed from any point.

**Recommended schema:**
```typescript
// src/mock-defence/types.ts
import { z } from "zod";

export const SessionStateSchema = z.object({
  sessionId: z.string(),           // e.g., "2026-03-17-01"
  opponentSlug: z.string(),
  startedAt: z.string(),           // ISO 8601
  lastUpdatedAt: z.string(),       // ISO 8601
  status: z.enum(["in_progress", "completed", "abandoned"]),
  totalQuestions: z.number(),
  currentQuestionIndex: z.number(), // 0-based index into selectedQuestionIds
  selectedQuestionIds: z.array(z.string()), // ordered Q-IDs to ask
  answeredQuestionIds: z.array(z.string()),
  skippedQuestionIds: z.array(z.string()),
  movedOnQuestionIds: z.array(z.string()), // follow-ups escaped with "move on"
});
```

### Pattern 5: Timestamped Session Folders

**What:** Each session gets a folder in `.defence/mock-sessions/{date}-{seq}/` (e.g., `2026-03-17-01`). Sequential numbering within a date handles multiple sessions per day.

**When to use:** Session creation. The `createSession` utility scans existing folders to determine the next sequence number.

### Anti-Patterns to Avoid

- **Storing full Q&A in session state JSON:** Session state is for resume only (indices, IDs). The transcript.md is the full record. Do not duplicate.
- **Hardcoding opponent data in the skill prompt:** The skill loads opponent profile data at runtime from JSON files. The prompt only describes HOW to use the data, not the data itself.
- **Building a custom conversation framework:** Claude Code already IS the conversation framework. The skill prompt guides the conversation; it does not need a loop engine or state machine in code.
- **Putting evaluation logic in TypeScript:** Answer evaluation is an LLM task. The skill prompt contains the evaluation rubric; TypeScript handles only file I/O and validation.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Answer evaluation | Custom NLP scoring | Claude's conversational evaluation via skill prompt rubric | Evaluation needs nuance, context, and domain knowledge -- exactly what LLMs are good at |
| Follow-up generation | Template-based follow-up system | Claude's adaptive follow-up within skill prompt | Follow-ups must be context-sensitive and opponent-calibrated; templates would feel robotic |
| Conversation management | Custom state machine / loop engine | Claude Code's native conversation capability + AskUserQuestion | Claude Code already manages multi-turn conversations; the skill prompt provides structure |
| Session folder naming | Manual date parsing + directory scanning | Simple utility function using `new Date().toISOString().slice(0,10)` + `readdirSync` | Trivial utility, but must handle edge cases (multiple sessions per day) |
| Question ordering | Custom sort in skill prompt | Utility function using established `LIKELIHOOD_ORDER` from writer.ts | Reuse existing likelihood ordering constant |

**Key insight:** This phase is 70% prompt engineering and 30% TypeScript utilities. The LLM does the hard work (evaluation, follow-ups, persona). TypeScript handles the boring work (file I/O, state serialization, folder management).

## Common Pitfalls

### Pitfall 1: Context Window Overflow in Long Sessions

**What goes wrong:** A 10-question session with evaluations, follow-ups, and suggested responses can generate enormous amounts of text. Claude's context window fills up, degrading response quality.

**Why it happens:** Each question-answer-evaluation cycle adds significant text. With follow-ups, a single question could be 5+ exchanges. Over 10 questions, that is 50+ exchanges.

**How to avoid:**
1. Write transcript entries to file incrementally (after each question, not at end of session). This provides a recovery point and avoids needing the full history in context.
2. The session state JSON provides the structural state. If context compacts, the skill can reconstruct position from state + files.
3. The skill prompt should instruct Claude to keep evaluations concise (3-5 sentences per dimension, not paragraphs).

**Warning signs:** Evaluation quality drops noticeably for later questions compared to earlier ones.

### Pitfall 2: Overly Verbose Evaluations

**What goes wrong:** The skill prompt asks for evaluation on four dimensions. Without clear length guidance, evaluations become lengthy essays that overwhelm the candidate and bloat the transcript.

**Why it happens:** Four dimensions (completeness, accuracy, specificity, self-awareness) each invite detailed analysis.

**How to avoid:** The skill prompt must specify evaluation format: a brief paragraph per dimension (2-3 sentences), followed by one overall takeaway. Total evaluation should be ~150-200 words, not 500+.

**Warning signs:** Candidate feedback shows the evaluations feel more like lectures than coaching.

### Pitfall 3: Session Resume Losing Conversation Context

**What goes wrong:** User resumes a session, but Claude has no memory of the previous conversation. The examiner persona resets, follow-up context is lost.

**Why it happens:** Claude sessions do not persist. Resume means starting a new Claude session and reconstructing state from files.

**How to avoid:** On resume, the skill prompt must:
1. Re-read the session state JSON to know position
2. Re-read the transcript.md to reconstruct what was discussed
3. Re-read the opponent profile to re-establish persona
4. Brief the user on where they left off before continuing

**Warning signs:** Resumed sessions feel disconnected from where the user stopped.

### Pitfall 4: Forgetting to Update Session State After Each Question

**What goes wrong:** Session state only gets written at the end. If the session is interrupted (user closes terminal, context compaction), progress is lost.

**Why it happens:** Developer writes state update at the end of the loop instead of after each question.

**How to avoid:** The skill prompt must explicitly instruct: "After each question-answer-evaluation cycle, update the session state JSON AND append to the transcript." This is the key instruction that enables reliable resume.

**Warning signs:** User reports losing progress after an interrupted session.

### Pitfall 5: Skill Prompt Becoming Too Long

**What goes wrong:** The mock defence skill prompt tries to contain everything: full evaluation rubric, persona instructions, session flow, state management, output format, error handling. It becomes 300+ lines and Claude struggles to follow all instructions consistently.

**Why it happens:** This is the most complex skill in the project. It has more responsibilities than any other skill.

**How to avoid:** Structure the skill prompt with clear sections and use `npx tsx -e` inline scripts to offload programmatic work. The prompt should focus on conversational logic and delegate data operations to TypeScript.

**Warning signs:** Claude inconsistently follows parts of the skill prompt, especially later sections.

### Pitfall 6: Report Card Missing "Moved On" Areas

**What goes wrong:** The report card only captures skipped questions but not areas where the candidate said "move on" during follow-ups.

**Why it happens:** "Move on" is a mid-evaluation escape, not a skip. It requires tracking within the evaluation flow, not just at the question level.

**How to avoid:** The `movedOnQuestionIds` array in session state captures these separately from `skippedQuestionIds`. Both feed into the report card.

**Warning signs:** Candidate reviews report card and does not see areas they struggled with during follow-ups.

## Code Examples

### Session State Schema

```typescript
// src/mock-defence/types.ts
import { z } from "zod";

export const SessionStateSchema = z.object({
  sessionId: z.string(),
  opponentSlug: z.string(),
  opponentName: z.string(),
  startedAt: z.string(),
  lastUpdatedAt: z.string(),
  status: z.enum(["in_progress", "completed", "abandoned"]),
  totalQuestions: z.number(),
  currentQuestionIndex: z.number(),
  selectedQuestionIds: z.array(z.string()),
  answeredQuestionIds: z.array(z.string()),
  skippedQuestionIds: z.array(z.string()),
  movedOnQuestionIds: z.array(z.string()),
});
export type SessionState = z.infer<typeof SessionStateSchema>;

export const SessionConfigSchema = z.object({
  questionCount: z.number().min(1).max(50).default(10),
  opponentSlug: z.string(),
});
export type SessionConfig = z.infer<typeof SessionConfigSchema>;
```

### Session Folder Resolution

```typescript
// src/mock-defence/session.ts
import { existsSync, readdirSync, mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import { SessionStateSchema, type SessionState } from "./types.js";

const SESSIONS_DIR = "mock-sessions";

/**
 * Find existing in-progress session, if any.
 */
export function findPendingSession(basePath: string): SessionState | null {
  const sessionsDir = join(basePath, DEFENCE_DIR, SESSIONS_DIR);
  if (!existsSync(sessionsDir)) return null;

  const folders = readdirSync(sessionsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort()
    .reverse(); // most recent first

  for (const folder of folders) {
    const statePath = join(sessionsDir, folder, "session-state.json");
    if (!existsSync(statePath)) continue;
    try {
      const raw = JSON.parse(readFileSync(statePath, "utf-8"));
      const parsed = SessionStateSchema.safeParse(raw);
      if (parsed.success && parsed.data.status === "in_progress") {
        return parsed.data;
      }
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Create a new session folder with initial state.
 */
export function createSession(
  basePath: string,
  opponentSlug: string,
  opponentName: string,
  selectedQuestionIds: string[],
): SessionState {
  const sessionsDir = join(basePath, DEFENCE_DIR, SESSIONS_DIR);
  mkdirSync(sessionsDir, { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const existing = readdirSync(sessionsDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith(today))
    .map(d => d.name);
  const seq = String(existing.length + 1).padStart(2, "0");
  const sessionId = `${today}-${seq}`;

  const sessionDir = join(sessionsDir, sessionId);
  mkdirSync(sessionDir, { recursive: true });

  const now = new Date().toISOString();
  const state: SessionState = {
    sessionId,
    opponentSlug,
    opponentName,
    startedAt: now,
    lastUpdatedAt: now,
    status: "in_progress",
    totalQuestions: selectedQuestionIds.length,
    currentQuestionIndex: 0,
    selectedQuestionIds,
    answeredQuestionIds: [],
    skippedQuestionIds: [],
    movedOnQuestionIds: [],
  };

  writeFileSync(
    join(sessionDir, "session-state.json"),
    JSON.stringify(state, null, 2) + "\n",
    "utf-8"
  );

  return state;
}

/**
 * Save updated session state.
 */
export function saveSessionState(basePath: string, state: SessionState): void {
  const statePath = join(
    basePath,
    DEFENCE_DIR,
    SESSIONS_DIR,
    state.sessionId,
    "session-state.json"
  );
  state.lastUpdatedAt = new Date().toISOString();
  writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf-8");
}

/**
 * Get the path to a session's directory.
 */
export function sessionDir(basePath: string, sessionId: string): string {
  return join(basePath, DEFENCE_DIR, SESSIONS_DIR, sessionId);
}
```

### Transcript Appending

```typescript
// src/mock-defence/writer.ts
import { appendFileSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";

const SESSIONS_DIR = "mock-sessions";

/**
 * Append a Q&A entry to the transcript markdown file.
 * Creates the file with a header if it does not exist.
 */
export function appendTranscriptEntry(
  basePath: string,
  sessionId: string,
  entry: {
    questionId: string;
    questionText: string;
    candidateAnswer: string;
    evaluation: string;
    followUps?: Array<{ question: string; answer: string; evaluation: string }>;
    showedSuggestedResponse: boolean;
  },
): void {
  const transcriptPath = join(
    basePath, DEFENCE_DIR, SESSIONS_DIR, sessionId, "transcript.md"
  );

  if (!existsSync(transcriptPath)) {
    writeFileSync(transcriptPath, "# Mock Defence Transcript\n\n", "utf-8");
  }

  const lines: string[] = [];
  lines.push(`## ${entry.questionId}`);
  lines.push("");
  lines.push(`**Question:** ${entry.questionText}`);
  lines.push("");
  lines.push("**Your answer:**");
  lines.push("");
  lines.push(entry.candidateAnswer);
  lines.push("");
  lines.push("**Evaluation:**");
  lines.push("");
  lines.push(entry.evaluation);
  lines.push("");

  if (entry.followUps && entry.followUps.length > 0) {
    lines.push("### Follow-ups");
    lines.push("");
    for (const fu of entry.followUps) {
      lines.push(`**Follow-up:** ${fu.question}`);
      lines.push("");
      lines.push(`**Your answer:** ${fu.answer}`);
      lines.push("");
      lines.push(`**Evaluation:** ${fu.evaluation}`);
      lines.push("");
    }
  }

  if (entry.showedSuggestedResponse) {
    lines.push("*Suggested response was shown after evaluation.*");
    lines.push("");
  }

  lines.push("---");
  lines.push("");

  appendFileSync(transcriptPath, lines.join("\n"), "utf-8");
}

/**
 * Write the session summary markdown.
 */
export function writeSummary(
  basePath: string,
  sessionId: string,
  summary: {
    opponentName: string;
    totalQuestions: number;
    answered: number;
    skipped: number;
    movedOn: number;
    strongAreas: string[];
    weakAreas: string[];
    studyFocus: string[];
  },
): void {
  const summaryPath = join(
    basePath, DEFENCE_DIR, SESSIONS_DIR, sessionId, "summary.md"
  );

  const lines: string[] = [];
  lines.push("# Mock Defence Summary");
  lines.push("");
  lines.push(`**Opponent:** ${summary.opponentName}`);
  lines.push(`**Date:** ${sessionId}`);
  lines.push(`**Questions:** ${summary.answered} answered, ${summary.skipped} skipped, ${summary.movedOn} moved on (of ${summary.totalQuestions} total)`);
  lines.push("");

  lines.push("## Strong Areas");
  lines.push("");
  for (const area of summary.strongAreas) {
    lines.push(`- ${area}`);
  }
  lines.push("");

  lines.push("## Areas for Improvement");
  lines.push("");
  for (const area of summary.weakAreas) {
    lines.push(`- ${area}`);
  }
  lines.push("");

  lines.push("## Recommended Study Focus");
  lines.push("");
  for (const focus of summary.studyFocus) {
    lines.push(`- ${focus}`);
  }
  lines.push("");

  writeFileSync(summaryPath, lines.join("\n"), "utf-8");
}

/**
 * Write the report card with skipped and moved-on areas.
 */
export function writeReportCard(
  basePath: string,
  sessionId: string,
  reportCard: {
    skippedQuestions: Array<{ id: string; question: string }>;
    movedOnQuestions: Array<{ id: string; question: string; reason: string }>;
  },
): void {
  const reportPath = join(
    basePath, DEFENCE_DIR, SESSIONS_DIR, sessionId, "report-card.md"
  );

  const lines: string[] = [];
  lines.push("# Mock Defence Report Card");
  lines.push("");
  lines.push("Questions below represent areas for further study. Review the predicted questions document for preparation guidance.");
  lines.push("");

  lines.push("## Skipped Questions");
  lines.push("");
  if (reportCard.skippedQuestions.length === 0) {
    lines.push("None -- you attempted every question!");
  } else {
    for (const q of reportCard.skippedQuestions) {
      lines.push(`- **${q.id}:** ${q.question}`);
    }
  }
  lines.push("");

  lines.push("## Moved On (Follow-ups Escaped)");
  lines.push("");
  if (reportCard.movedOnQuestions.length === 0) {
    lines.push("None -- you engaged fully with all follow-ups!");
  } else {
    for (const q of reportCard.movedOnQuestions) {
      lines.push(`- **${q.id}:** ${q.question}`);
      lines.push(`  *Reason:* ${q.reason}`);
    }
  }
  lines.push("");

  writeFileSync(reportPath, lines.join("\n"), "utf-8");
}

/**
 * Update cumulative progress.md across all sessions.
 */
export function updateProgress(
  basePath: string,
  allSessions: Array<{
    sessionId: string;
    date: string;
    opponentName: string;
    answered: string[];
    skipped: string[];
    movedOn: string[];
    totalQuestions: number;
  }>,
  totalPredictedQuestions: number,
): void {
  const progressPath = join(
    basePath, DEFENCE_DIR, "mock-sessions", "progress.md"
  );

  const allAnswered = new Set(allSessions.flatMap(s => s.answered));
  const allAttempted = new Set([
    ...allSessions.flatMap(s => s.answered),
    ...allSessions.flatMap(s => s.skipped),
    ...allSessions.flatMap(s => s.movedOn),
  ]);

  const lines: string[] = [];
  lines.push("# Mock Defence Progress");
  lines.push("");
  lines.push(`**Total sessions:** ${allSessions.length}`);
  lines.push(`**Questions practiced:** ${allAnswered.size} / ${totalPredictedQuestions}`);
  lines.push(`**Questions attempted:** ${allAttempted.size} / ${totalPredictedQuestions}`);
  lines.push("");

  lines.push("## Session History");
  lines.push("");
  lines.push("| Session | Date | Opponent | Answered | Skipped | Moved On |");
  lines.push("|---------|------|----------|----------|---------|----------|");
  for (const s of allSessions) {
    lines.push(`| ${s.sessionId} | ${s.date} | ${s.opponentName} | ${s.answered.length} | ${s.skipped.length} | ${s.movedOn.length} |`);
  }
  lines.push("");

  // Remaining gaps
  lines.push("## Remaining Gaps");
  lines.push("");
  lines.push("Questions not yet practiced (review `predicted-questions.md` for these):");
  lines.push("");

  writeFileSync(progressPath, lines.join("\n"), "utf-8");
}
```

### Skill Prompt Structure (Key Sections)

The mock defence skill prompt should follow this high-level structure:

```markdown
---
name: mock-defence
description: "Start an interactive mock PhD defence session"
allowed-tools: Read, Write, Bash, AskUserQuestion, Glob, Edit
---

# Mock Defence Session

[Persona introduction and role description]

## Step 1 - Check Prerequisites
[Verify pipeline is complete via readPipelineStatus()]

## Step 2 - Check for Pending Sessions
[Use findPendingSession() -- offer resume or fresh start]

## Step 3 - Load Data
[Load predicted questions, suggested responses, opponent profile]

## Step 4 - Session Setup
[Select questions by count, introduce examiner persona]

## Step 5 - Question Loop
[For each question: present -> collect answer -> evaluate -> offer follow-ups -> offer model answer -> update state]

## Step 6 - Skipped Question Pass
[Re-present skipped questions for second attempt]

## Step 7 - Session Summary
[Generate and write summary.md, report-card.md, update progress.md]
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Static question lists printed for self-study | Interactive LLM-driven mock sessions with real-time evaluation | Enabled by Claude Code skill system | Transforms passive prep into active practice |
| Fixed follow-up question templates | Adaptive follow-ups based on answer quality and opponent profile | Enabled by LLM conversational capability | More realistic and useful preparation |

**Relevant project evolution:**
- Phase 5 established the predicted questions data format (PredictedQuestionSchema) that mock defence consumes
- Phase 6 established the orchestrator skill prompt pattern that mock defence extends
- The `AskUserQuestion` tool usage pattern was established in Phase 1's setup skill

## Open Questions

1. **How to handle multi-opponent scenarios**
   - What we know: Config can have multiple opponents. Predicted questions reference specific opponents.
   - What's unclear: Should the mock defence ask "Which opponent would you like to practice against?" if there are multiple? Or always use the primary?
   - Recommendation: If multiple opponents have profiles, ask the user to choose. Default to primary opponent. The data already has `opponentName` in the question metadata, so filtering by opponent is straightforward.

2. **Transcript size for long sessions**
   - What we know: Appending incrementally avoids losing data. But re-reading the full transcript on resume could be large.
   - What's unclear: If a 10-question session with follow-ups produces a 5000-word transcript, does re-reading it on resume cause context issues?
   - Recommendation: On resume, read only the last 2-3 transcript entries (for conversational continuity) rather than the full transcript. The session state JSON has the structural info needed.

3. **Progress.md "remaining gaps" section**
   - What we know: We need to list question IDs not yet practiced.
   - What's unclear: Should we load all predicted questions to compute the gap, or just track what was practiced?
   - Recommendation: The progress updater should accept the full question list and compute the set difference. This is a simple utility.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | vitest.config.ts (exists, minimal config with globals: true) |
| Quick run command | `npx vitest run src/mock-defence/` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MOCK-01 | Session creation, folder naming, pipeline prereq check | unit | `npx vitest run src/mock-defence/session.test.ts -x` | Wave 0 |
| MOCK-02 | Question loading and ordering by likelihood | unit | `npx vitest run src/mock-defence/session.test.ts -x` | Wave 0 |
| MOCK-03 | Evaluation output structure (4 dimensions) | manual-only | N/A -- evaluation is LLM-generated in skill prompt | N/A |
| MOCK-04 | Follow-up generation | manual-only | N/A -- follow-ups are LLM-generated in skill prompt | N/A |
| MOCK-05 | Examiner persona calibration | manual-only | N/A -- persona is LLM behavior from skill prompt | N/A |
| MOCK-06 | Session output files (transcript, summary, report card, progress) | unit | `npx vitest run src/mock-defence/writer.test.ts -x` | Wave 0 |
| DOCS-02 | README completeness | manual-only | N/A -- documentation review | N/A |

**Note:** MOCK-03, MOCK-04, and MOCK-05 are fundamentally about LLM behavior directed by the skill prompt. They cannot be unit-tested. Their verification is via manual mock defence session testing.

### Sampling Rate

- **Per task commit:** `npx vitest run src/mock-defence/`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/mock-defence/types.test.ts` -- covers session state schema validation (MOCK-01)
- [ ] `src/mock-defence/session.test.ts` -- covers session creation, pending session detection, state saving (MOCK-01, MOCK-02)
- [ ] `src/mock-defence/writer.test.ts` -- covers transcript appending, summary, report card, progress update (MOCK-06)
- [ ] `src/mock-defence/index.ts` -- barrel exports

## Sources

### Primary (HIGH confidence)

- Project codebase inspection: `skills/prepare/SKILL.md`, `skills/setup/SKILL.md`, `skills/mock-defence/SKILL.md` (placeholder), `.claude/skills/defence-prep-mock-defence/SKILL.md` (placeholder) -- established skill prompt patterns
- Project codebase inspection: `src/questions/types.ts` -- PredictedQuestionSchema, SuggestedResponseSchema (exact data structures mock defence consumes)
- Project codebase inspection: `src/opponent/types.ts` -- OpponentProfile with researchThemes, publications (data for examiner persona)
- Project codebase inspection: `src/pipeline/status.ts` -- readPipelineStatus() API (prerequisite check)
- Project codebase inspection: `src/config/defaults.ts` -- DEFENCE_DIR, DEFENCE_DIRS includes "mock-sessions"
- Project codebase inspection: `src/questions/writer.ts` -- LIKELIHOOD_ORDER, groupByLikelihood pattern (reuse for question ordering)
- `07-CONTEXT.md` -- locked decisions on session flow, evaluation style, persona, output format

### Secondary (MEDIUM confidence)

- Project codebase inspection: All existing test files (19 test files across 6 modules) -- established test patterns with vitest, vi.mock for fs, temporary directories for integration tests

### Tertiary (LOW confidence)

- None. All findings are based on direct codebase inspection and locked user decisions.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - no new dependencies, all patterns established in prior phases
- Architecture: HIGH - follows established skill prompt + TypeScript utility pattern from Phases 1, 5, and 6
- Pitfalls: HIGH - derived from understanding of Claude Code conversation model and established project patterns
- Code examples: HIGH - based on direct reading of existing code patterns (writer.ts, session types, skill prompts)

**Research date:** 2026-03-17
**Valid until:** Indefinite (stable internal architecture, no external dependencies)
