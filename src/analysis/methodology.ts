/**
 * Methodology analysis finding type and schema.
 * Extends BaseFinding with methodology-specific discriminant fields.
 */

import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const MethodologyIssueCategorySchema = z.enum([
  "statistical",
  "design",
  "sampling",
  "measurement",
  "controls",
  "replication",
]);
export type MethodologyIssueCategory = z.infer<typeof MethodologyIssueCategorySchema>;

export const MethodologyFindingSchema = BaseFindingSchema.extend({
  type: z.literal("methodology"),
  issueCategory: MethodologyIssueCategorySchema,
});
export type MethodologyFinding = z.infer<typeof MethodologyFindingSchema>;

export const MethodologyAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(MethodologyFindingSchema),
});
export type MethodologyAnalysis = z.infer<typeof MethodologyAnalysisSchema>;
