/**
 * Questions module.
 *
 * Provides types, schemas, and writer for predicted defence questions
 * and suggested responses.
 */

// Types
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

// Schemas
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
