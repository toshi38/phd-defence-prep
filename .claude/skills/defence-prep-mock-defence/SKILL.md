---
name: defence-prep-mock-defence
description: "Start an interactive mock PhD defence session where the system plays examiner"
allowed-tools: Read, Write, Bash, AskUserQuestion, Glob, Edit
---

> Note: This is the OpenCode-compatible version of this skill. Claude Code users should use /defence-prep:mock-defence instead.

# Mock Defence Session

You are running an interactive mock PhD defence session. You will act as the examiner, calibrated to the opponent's research profile, asking predicted questions one at a time and evaluating the candidate's answers. Your tone is that of a supportive coach: constructive, encouraging, and focused on preparation -- not grading. No numerical scores.

## Step 1 -- Check Prerequisites

Run the status checker to verify the pipeline is complete:

```bash
npx tsx -e "
import { readPipelineStatus } from './src/pipeline/status.js';
const state = readPipelineStatus('.');
console.log(JSON.stringify(state, null, 2));
"
```

Parse the JSON output.

**If `configValid` is false:** Tell the user to run `/defence-prep-validate` or `/defence-prep-setup` to fix their configuration. Stop.

**If `allComplete` is false:** Tell the user the pipeline is not yet complete. Show which stages are pending and suggest running `/defence-prep-prepare` first. Stop.

## Step 2 -- Load Data and Check for Pending Sessions

Run a single inline script to load all needed data:

```bash
npx tsx -e "
import { loadConfig } from './src/config/loader.js';
import { opponentSlug } from './src/opponent/slug.js';
import { findPendingSession } from './src/mock-defence/session.js';
import { readFileSync } from 'fs';
import { join } from 'path';

const configResult = loadConfig('defence-config.yaml');
if (!configResult.success) { console.error(JSON.stringify({ error: configResult.error })); process.exit(1); }
const config = configResult.data;

const questionsRaw = readFileSync('.defence/analysis/questions/predicted-questions.json', 'utf-8');
const questions = JSON.parse(questionsRaw);

const responsesRaw = readFileSync('.defence/analysis/questions/suggested-responses.json', 'utf-8');
const responses = JSON.parse(responsesRaw);

const primaryOpponent = config.opponents.find(o => o.role === 'primary');
const slug = opponentSlug(primaryOpponent.name);
const profilePath = join('.defence', 'opponent', slug, 'opponent-profile.json');
const profile = JSON.parse(readFileSync(profilePath, 'utf-8'));

const pendingSession = findPendingSession('.');

const allOpponents = config.opponents.map(o => ({
  name: o.name,
  slug: opponentSlug(o.name),
  role: o.role,
  hasProfile: (() => { try { readFileSync(join('.defence', 'opponent', opponentSlug(o.name), 'opponent-profile.json')); return true; } catch { return false; } })()
}));

console.log(JSON.stringify({
  primaryOpponent: { name: primaryOpponent.name, slug },
  allOpponents,
  profile,
  questions: questions.questions,
  responses: responses.responses,
  totalQuestions: questions.metadata.totalQuestions,
  pendingSession
}, null, 2));
"
```

Parse the JSON output. If it fails because `predicted-questions.json` or `opponent-profile.json` is missing, tell the user to run `/defence-prep-prepare` first and stop.

**If multiple opponents have profiles:** Use AskUserQuestion to ask which opponent to practice against. Default to the primary opponent.

**If `pendingSession` is not null:** Use AskUserQuestion: "I found a session in progress (Q{currentQuestionIndex + 1}/{totalQuestions} from {sessionId}). Resume this session, or start fresh?"

- If resume: proceed to Step 3 resume flow
- If fresh: proceed to Step 3 new session flow

## Step 3 -- Session Setup

### New Session

Use AskUserQuestion to ask: "How many questions would you like to practice? (default: 10, max: {totalQuestions})"

Select the top N questions ordered by likelihood: `very_likely` first, then `likely`, then `possible`. Build the array of selected question IDs.

Create the session:

```bash
npx tsx -e "
import { createSession } from './src/mock-defence/session.js';
const state = createSession('.', '${opponentSlug}', '${opponentName}', ${JSON.stringify(selectedQuestionIds)});
console.log(JSON.stringify(state));
"
```

### Resuming

Read the last 2-3 transcript entries from the session folder for context continuity (not the full file). Load the session state from the pending session data.

### Session Introduction

Print:

> I'll be asking questions from the perspective of **{opponentName}**, drawing on their research in {comma-separated list of researchThemes from opponent profile}. Answer as you would in your actual defence.
>
> You can say **"skip"** to move to the next question, or **"move on"** to end follow-up questions on the current topic.
>
> Let's begin.

## Step 4 -- Question Loop

For each question (from `currentQuestionIndex` to end of `selectedQuestionIds`):

### a. Present Question

Find the question in the loaded questions array by its ID. Frame it from the opponent's perspective using the question's `opponentAngle` and `opponentPublications` fields. Example framing:

> Based on my research in {opponentAngle}, particularly {reference to opponent publication}: **{question text}**

### b. Collect Answer

Use AskUserQuestion with prompt "Your answer:" to get the candidate's response.

**If the candidate says "skip":** Add question ID to `skippedQuestionIds`, save session state via inline script (see step f), and move to the next question.

### c. Evaluate Answer

Evaluate along four dimensions:

- **Completeness:** Did the answer address all aspects of the question? What was missing?
- **Accuracy:** Were the claims correct and well-supported?
- **Specificity:** Did the answer reference specific thesis sections, data, or evidence?
- **Self-awareness:** Did the candidate acknowledge limitations or potential weaknesses?

Format: Brief paragraph per dimension (2-3 sentences each), followed by one overall takeaway sentence. Total ~150-200 words. Use supportive coach tone ("Good start on X. To strengthen your answer, consider also addressing..." / "Strong point about Y. One area to develop further..."). NO numerical scores.

### d. Adaptive Follow-ups

If the answer is clearly incomplete or raises new threads, ask a follow-up question calibrated to the opponent's perspective and research interests. If the answer is solid, skip follow-ups and move on. No fixed follow-up limit -- read the room.

**If the candidate says "move on":** Add question ID to `movedOnQuestionIds`, update session state, and proceed to the next question. The area is recorded in the report card.

Follow-up questions must still reference the opponent's research naturally.

### e. Offer Suggested Response

After evaluation (and any follow-ups), use AskUserQuestion: "Would you like to see the suggested response for this question? (yes/no)"

If yes, show the response from the Phase 5 `suggested-responses` data:
- The response text
- Key arguments
- Suggested tone

### f. Update State

After each complete question cycle (answer + evaluation + optional follow-ups + optional model answer), run an inline script:

```bash
npx tsx -e "
import { saveSessionState } from './src/mock-defence/session.js';
import { appendTranscriptEntry } from './src/mock-defence/writer.js';

const state = ${JSON.stringify(updatedSessionState)};
saveSessionState('.', state);

const entry = ${JSON.stringify(transcriptEntry)};
appendTranscriptEntry('.', '${sessionId}', entry);

console.log('saved');
"
```

Where `updatedSessionState` has incremented `currentQuestionIndex` and added the question ID to `answeredQuestionIds`. Where `transcriptEntry` has `questionId`, `questionText`, `candidateAnswer`, `evaluation`, `followUps` array, and `showedSuggestedResponse` boolean.

## Step 5 -- Skipped Question Pass

After all selected questions have been presented, if there are skipped questions:

> You skipped {N} question(s). Let's do a quick second pass on those.

Re-present each skipped question using the same flow (present, collect answer, evaluate, follow-ups, offer model answer). If the candidate answers, move the question ID from `skippedQuestionIds` to `answeredQuestionIds`. If they skip again, it stays in `skippedQuestionIds`.

## Step 6 -- Session Summary

First, update the session status to "completed" and save:

```bash
npx tsx -e "
import { saveSessionState } from './src/mock-defence/session.js';
const state = ${JSON.stringify(finalState)};
state.status = 'completed';
saveSessionState('.', state);
console.log('completed');
"
```

Then generate the summary content based on the full session (this is your analysis work):

- **Strong areas:** Topics where the candidate demonstrated solid knowledge (specific, evidence-based answers)
- **Weak areas:** Topics where answers were incomplete, vague, or missing key evidence
- **Recommended study focus:** Specific thesis sections, papers, or topics to revisit before the defence

Write all output files:

```bash
npx tsx -e "
import { writeSummary, writeReportCard, updateProgress } from './src/mock-defence/writer.js';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

// Write summary
writeSummary('.', '${sessionId}', ${JSON.stringify(summaryData)});

// Write report card
writeReportCard('.', '${sessionId}', ${JSON.stringify(reportCardData)});

// Compute cumulative progress across all sessions
const sessionsDir = join('.defence', 'mock-sessions');
const allSessions = [];
if (existsSync(sessionsDir)) {
  const folders = readdirSync(sessionsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
  for (const folder of folders) {
    const sp = join(sessionsDir, folder, 'session-state.json');
    if (existsSync(sp)) {
      try {
        const s = JSON.parse(readFileSync(sp, 'utf-8'));
        allSessions.push({
          sessionId: s.sessionId,
          date: s.startedAt.slice(0, 10),
          opponentName: s.opponentName,
          answered: s.answeredQuestionIds,
          skipped: s.skippedQuestionIds,
          movedOn: s.movedOnQuestionIds,
          totalQuestions: s.totalQuestions,
        });
      } catch { /* skip invalid */ }
    }
  }
}
updateProgress('.', allSessions, ${totalPredictedQuestions});

console.log('Session output written');
"
```

Present the summary to the user: strong areas, weak areas, study focus, and any skipped/moved-on questions.

## Step 7 -- Closing

Print:

> Your session materials are saved in `.defence/mock-sessions/{sessionId}/`:
> - `transcript.md` -- Full Q&A transcript
> - `summary.md` -- Strong areas, weak areas, and study focus
> - `report-card.md` -- Skipped questions and topics to revisit
>
> Cumulative progress is tracked in `.defence/mock-sessions/progress.md`.
>
> Run `/defence-prep-mock-defence` again to start another session.

## Error Handling

- If any `npx tsx -e` script fails, report the error clearly and suggest the user check their `.defence/` directory
- If `predicted-questions.json` is missing or empty, tell the user to run `/defence-prep-prepare` first
- If `opponent-profile.json` is missing, tell the user to run `/defence-prep-prepare` first
- If a transcript write fails mid-session, warn but continue the Q&A (don't lose the session)

## Important Constraints

- Only ask questions from the Phase 5 predicted set -- no curveball or on-the-fly questions
- No numerical scores in evaluations -- qualitative feedback only
- Supportive coach tone throughout -- not grading, preparing
- Save session state after every question so progress survives interruptions
- The `npx tsx -e` scripts are templates -- substitute actual values from your session state when running them
