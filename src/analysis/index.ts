/**
 * Analysis module.
 *
 * Provides types, schemas, and writer for the four thesis analysis types:
 * methodology, literature, logic, and overlap.
 */

// Shared types
export type {
  Severity,
  Confidence,
  AnalysisMetadata,
  BaseFinding,
} from "./types.js";

export {
  SeveritySchema,
  ConfidenceSchema,
  AnalysisMetadataSchema,
  BaseFindingSchema,
} from "./types.js";

// Methodology analysis
export type {
  MethodologyIssueCategory,
  MethodologyFinding,
  MethodologyAnalysis,
} from "./methodology.js";

export {
  MethodologyIssueCategorySchema,
  MethodologyFindingSchema,
  MethodologyAnalysisSchema,
} from "./methodology.js";

// Literature analysis
export type {
  LiteratureGapType,
  LiteratureFinding,
  LiteratureAnalysis,
} from "./literature.js";

export {
  LiteratureGapTypeSchema,
  LiteratureFindingSchema,
  LiteratureAnalysisSchema,
} from "./literature.js";

// Logic analysis
export type {
  LogicWeaknessType,
  LogicFinding,
  LogicAnalysis,
} from "./logic.js";

export {
  LogicWeaknessTypeSchema,
  LogicFindingSchema,
  LogicAnalysisSchema,
} from "./logic.js";

// Overlap analysis
export type {
  OverlapStrength,
  RiskLevel,
  ThemeChapterIntersection,
  HighRiskArea,
  OverlapAnalysis,
} from "./overlap.js";

export {
  OverlapStrengthSchema,
  RiskLevelSchema,
  ThemeChapterIntersectionSchema,
  HighRiskAreaSchema,
  OverlapAnalysisSchema,
} from "./overlap.js";

// Writer
export type { AnalysisOutput, AnalysisType } from "./writer.js";

export {
  writeAnalysis,
  formatMethodologyMarkdown,
  formatLiteratureMarkdown,
  formatLogicMarkdown,
  formatOverlapMarkdown,
} from "./writer.js";
