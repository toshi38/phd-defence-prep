/**
 * Dynamic agent types and zod schemas.
 * Extends the base analysis types for dynamically generated specialist agents.
 */

import { z } from "zod";
import {
  BaseFindingSchema,
  AnalysisMetadataSchema,
} from "../analysis/types.js";

/** Sources from which a dynamic topic can be detected */
export const TopicSourceSchema = z.enum([
  "thesis_content",
  "methodology",
  "framework",
  "domain_technique",
]);
export type TopicSource = z.infer<typeof TopicSourceSchema>;

/** Available base templates for generating specialist agent prompts */
export const BaseTemplateSchema = z.enum([
  "methodology-deep-dive",
  "theoretical-framework",
  "interdisciplinary",
]);
export type BaseTemplate = z.infer<typeof BaseTemplateSchema>;

/** A dynamically detected topic that warrants specialist analysis */
export const DynamicTopicSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  relevantSectionIds: z.array(z.string()),
  detectedFrom: TopicSourceSchema,
  baseTemplate: BaseTemplateSchema,
  opponentRelevance: z.string(),
  keywords: z.array(z.string()),
});
export type DynamicTopic = z.infer<typeof DynamicTopicSchema>;

/** Output of the topic detection phase */
export const TopicDetectionOutputSchema = z.object({
  thesisTitle: z.string(),
  detectedAt: z.string(),
  totalTopicsDetected: z.number(),
  topics: z.array(DynamicTopicSchema),
});
export type TopicDetectionOutput = z.infer<typeof TopicDetectionOutputSchema>;

/** A finding produced by a dynamic specialist agent */
export const DynamicFindingSchema = BaseFindingSchema.extend({
  type: z.literal("dynamic"),
  topicId: z.string(),
  topicName: z.string(),
  specialistArea: z.string(),
});
export type DynamicFinding = z.infer<typeof DynamicFindingSchema>;

/** Metadata for a dynamic analysis -- extends base with topic info */
export const DynamicAnalysisMetadataSchema = AnalysisMetadataSchema.extend({
  analysisType: z.literal("dynamic"),
  topicId: z.string(),
  topicName: z.string(),
  generatedFrom: BaseTemplateSchema,
});
export type DynamicAnalysisMetadata = z.infer<typeof DynamicAnalysisMetadataSchema>;

/** Complete dynamic analysis output */
export const DynamicAnalysisSchema = z.object({
  metadata: DynamicAnalysisMetadataSchema,
  findings: z.array(DynamicFindingSchema),
});
export type DynamicAnalysis = z.infer<typeof DynamicAnalysisSchema>;

/** Metadata about a generated agent prompt */
export const GeneratedPromptMetadataSchema = z.object({
  topicId: z.string(),
  topicName: z.string(),
  baseTemplate: BaseTemplateSchema,
  generatedAt: z.string(),
  promptPath: z.string(),
  relevantSectionIds: z.array(z.string()),
});
export type GeneratedPromptMetadata = z.infer<typeof GeneratedPromptMetadataSchema>;
