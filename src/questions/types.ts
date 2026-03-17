/**
 * Question prediction types and zod schemas.
 * Defines PredictedQuestion, SuggestedResponse, and their output containers.
 * Used by the question-predictor subagent and the dual-document writer.
 */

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
  keyPoints: z.array(z.string()),
  evidenceToReference: z.array(z.string()),
  trapsToAvoid: z.array(z.string()),
});
export type PreparationGuidance = z.infer<typeof PreparationGuidanceSchema>;

/** A single predicted defence question */
export const PredictedQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  category: QuestionCategorySchema,
  likelihood: LikelihoodSchema,
  likelihoodRationale: z.string(),

  // Traceability
  sourceFindings: z.array(z.string()),
  sourceSections: z.array(z.string()),
  opponentAngle: z.string(),
  opponentPublications: z.array(z.string()),

  // Preparation
  preparationGuidance: PreparationGuidanceSchema,
});
export type PredictedQuestion = z.infer<typeof PredictedQuestionSchema>;

/** A suggested response for a predicted question (separate document) */
export const SuggestedResponseSchema = z.object({
  questionId: z.string(),
  response: z.string(),
  keyArguments: z.array(z.string()),
  supportingEvidence: z.array(z.string()),
  tone: z.string(),
});
export type SuggestedResponse = z.infer<typeof SuggestedResponseSchema>;

/** Metadata for the question prediction output */
export const QuestionPredictionMetadataSchema = z.object({
  thesisTitle: z.string(),
  opponentName: z.string(),
  generatedAt: z.string(),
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
    note: z.string(),
  }),
  responses: z.array(SuggestedResponseSchema),
});
export type SuggestedResponsesOutput = z.infer<typeof SuggestedResponsesOutputSchema>;
