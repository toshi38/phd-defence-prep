/**
 * Opponent-thesis overlap analysis type and schema.
 * Structurally different from the other three: uses a theme-chapter matrix
 * instead of a findings list.
 */

import { z } from "zod";
import { AnalysisMetadataSchema } from "./types.js";

export const OverlapStrengthSchema = z.enum(["strong", "moderate", "weak", "none"]);
export type OverlapStrength = z.infer<typeof OverlapStrengthSchema>;

export const RiskLevelSchema = z.enum(["critical", "high", "moderate"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const ThemeChapterIntersectionSchema = z.object({
  theme: z.object({
    name: z.string(),
    description: z.string(),
  }),
  chapters: z.array(
    z.object({
      sectionId: z.string(),
      sectionTitle: z.string(),
      overlapStrength: OverlapStrengthSchema,
      overlapDescription: z.string(),
    })
  ),
});
export type ThemeChapterIntersection = z.infer<typeof ThemeChapterIntersectionSchema>;

export const HighRiskAreaSchema = z.object({
  rank: z.number(),
  theme: z.string(),
  sectionId: z.string(),
  sectionTitle: z.string(),
  riskLevel: RiskLevelSchema,
  reason: z.string(),
  opponentPapers: z.array(z.string()),
});
export type HighRiskArea = z.infer<typeof HighRiskAreaSchema>;

export const OverlapAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  themeChapterMatrix: z.array(ThemeChapterIntersectionSchema),
  highRiskAreas: z.array(HighRiskAreaSchema),
  summary: z.string(),
});
export type OverlapAnalysis = z.infer<typeof OverlapAnalysisSchema>;
