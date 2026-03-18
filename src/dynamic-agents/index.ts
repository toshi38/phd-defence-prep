/**
 * Dynamic agents module.
 *
 * Provides types, schemas, detector, generator, and writer for dynamically
 * generated specialist analysis agents.
 */

// Types and schemas
export type {
  TopicSource,
  BaseTemplate,
  DynamicTopic,
  TopicDetectionOutput,
  DynamicFinding,
  DynamicAnalysisMetadata,
  DynamicAnalysis,
  GeneratedPromptMetadata,
} from "./types.js";

export {
  TopicSourceSchema,
  BaseTemplateSchema,
  DynamicTopicSchema,
  TopicDetectionOutputSchema,
  DynamicFindingSchema,
  DynamicAnalysisMetadataSchema,
  DynamicAnalysisSchema,
  GeneratedPromptMetadataSchema,
} from "./types.js";

// Detector
export type { DetectorInputData } from "./detector.js";

export { gatherDetectorInputs } from "./detector.js";

// Generator
export { generatePrompt } from "./generator.js";

// Writer
export {
  writeTopicDetection,
  writeGeneratedPrompt,
  writeDynamicAnalysis,
  formatDynamicMarkdown,
} from "./writer.js";
