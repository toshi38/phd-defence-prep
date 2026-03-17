/**
 * Mock defence session types and zod schemas.
 * Defines SessionState, SessionConfig, and TranscriptEntry.
 * Used by session management and output writers.
 */

import { z } from "zod";

/** Session state for resume support */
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

/** Configuration for starting a mock defence session */
export const SessionConfigSchema = z.object({
  questionCount: z.number().min(1).max(50).default(10),
  opponentSlug: z.string(),
});
export type SessionConfig = z.infer<typeof SessionConfigSchema>;

/** A single Q&A entry in the transcript */
export const TranscriptEntrySchema = z.object({
  questionId: z.string(),
  questionText: z.string(),
  candidateAnswer: z.string(),
  evaluation: z.string(),
  followUps: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        evaluation: z.string(),
      }),
    )
    .default([]),
  showedSuggestedResponse: z.boolean(),
});
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;
