import {
  existsSync,
  writeFileSync,
  appendFileSync,
} from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";
import type { TranscriptEntry } from "./types.js";

const SESSIONS_DIR = "mock-sessions";

export function appendTranscriptEntry(
  basePath: string,
  sessionId: string,
  entry: TranscriptEntry,
): void {
  const transcriptPath = join(
    basePath,
    DEFENCE_DIR,
    SESSIONS_DIR,
    sessionId,
    "transcript.md",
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

  if (entry.followUps.length > 0) {
    lines.push("### Follow-ups");
    lines.push("");
    for (const fu of entry.followUps) {
      lines.push(`**Q:** ${fu.question}`);
      lines.push("");
      lines.push(`**A:** ${fu.answer}`);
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
  const lines: string[] = [];
  lines.push("# Mock Defence Summary");
  lines.push("");
  lines.push(`**Opponent:** ${summary.opponentName}`);
  lines.push(`**Session:** ${sessionId}`);
  lines.push(
    `**Questions:** ${summary.totalQuestions} total | ${summary.answered} answered | ${summary.skipped} skipped | ${summary.movedOn} moved on`,
  );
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

  const summaryPath = join(
    basePath,
    DEFENCE_DIR,
    SESSIONS_DIR,
    sessionId,
    "summary.md",
  );
  writeFileSync(summaryPath, lines.join("\n"), "utf-8");
}

export function writeReportCard(
  basePath: string,
  sessionId: string,
  reportCard: {
    skippedQuestions: Array<{ id: string; question: string }>;
    movedOnQuestions: Array<{
      id: string;
      question: string;
      reason: string;
    }>;
  },
): void {
  const lines: string[] = [];
  lines.push("# Mock Defence Report Card");
  lines.push("");
  lines.push(
    "Questions below represent areas for further study. Review the predicted questions document for preparation guidance.",
  );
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

  const reportPath = join(
    basePath,
    DEFENCE_DIR,
    SESSIONS_DIR,
    sessionId,
    "report-card.md",
  );
  writeFileSync(reportPath, lines.join("\n"), "utf-8");
}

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
  const allAnswered = new Set<string>();
  const allAttempted = new Set<string>();
  for (const s of allSessions) {
    for (const id of s.answered) allAnswered.add(id);
    for (const id of s.answered) allAttempted.add(id);
    for (const id of s.skipped) allAttempted.add(id);
    for (const id of s.movedOn) allAttempted.add(id);
  }

  const lines: string[] = [];
  lines.push("# Mock Defence Progress");
  lines.push("");
  lines.push(`**Total sessions:** ${allSessions.length}`);
  lines.push(
    `**Questions practiced:** ${allAnswered.size}/${totalPredictedQuestions}`,
  );
  lines.push(`**Questions attempted:** ${allAttempted.size}`);
  lines.push("");
  lines.push("## Session History");
  lines.push("");
  lines.push("| Session | Date | Opponent | Answered | Skipped | Moved On |");
  lines.push("|---------|------|----------|----------|---------|----------|");
  for (const s of allSessions) {
    lines.push(
      `| ${s.sessionId} | ${s.date} | ${s.opponentName} | ${s.answered.length} | ${s.skipped.length} | ${s.movedOn.length} |`,
    );
  }
  lines.push("");
  lines.push("## Remaining Gaps");
  lines.push("");
  lines.push(
    "Questions not yet practiced are listed in predicted-questions.md.",
  );
  lines.push("");

  const progressPath = join(basePath, DEFENCE_DIR, SESSIONS_DIR, "progress.md");
  writeFileSync(progressPath, lines.join("\n"), "utf-8");
}
