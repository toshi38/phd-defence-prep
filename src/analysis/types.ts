/**
 * Shared analysis types and zod schemas.
 * All four analysis types (methodology, literature, logic, overlap) extend these.
 */

import { z } from "zod";

/** Severity levels for analysis findings */
export const SeveritySchema = z.enum(["critical", "major", "minor"]);
export type Severity = z.infer<typeof SeveritySchema>;

/** Confidence in the finding */
export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

/** Metadata common to all analysis outputs */
export const AnalysisMetadataSchema = z.object({
  analysisType: z.enum(["methodology", "literature", "logic", "overlap"]),
  thesisTitle: z.string(),
  opponentName: z.string(),
  analyzedAt: z.string(), // ISO 8601
  sectionsCovered: z.number(),
  totalFindings: z.number(),
});
export type AnalysisMetadata = z.infer<typeof AnalysisMetadataSchema>;

/** Base finding that all specific finding types extend */
export const BaseFindingSchema = z.object({
  id: z.string(),
  sectionIds: z.array(z.string()),
  sectionTitles: z.array(z.string()),
  description: z.string(),
  severity: SeveritySchema,
  confidence: ConfidenceSchema,
  quote: z.string().nullable(),
  recommendation: z.string(),
});
export type BaseFinding = z.infer<typeof BaseFindingSchema>;
