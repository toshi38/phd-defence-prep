/**
 * Literature gap analysis finding type and schema.
 * Extends BaseFinding with literature-specific discriminant fields.
 */

import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const LiteratureGapTypeSchema = z.enum([
  "uncited_important",
  "outdated_reference",
  "missing_opponent_citation",
  "incomplete_coverage",
]);
export type LiteratureGapType = z.infer<typeof LiteratureGapTypeSchema>;

export const LiteratureFindingSchema = BaseFindingSchema.extend({
  type: z.literal("literature"),
  gapType: LiteratureGapTypeSchema,
  relatedPublication: z.string().nullable(),
});
export type LiteratureFinding = z.infer<typeof LiteratureFindingSchema>;

export const LiteratureAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(LiteratureFindingSchema),
});
export type LiteratureAnalysis = z.infer<typeof LiteratureAnalysisSchema>;
