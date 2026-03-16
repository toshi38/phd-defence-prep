/**
 * Logical weakness analysis finding type and schema.
 * Extends BaseFinding with logic-specific discriminant fields.
 */

import { z } from "zod";
import { BaseFindingSchema, AnalysisMetadataSchema } from "./types.js";

export const LogicWeaknessTypeSchema = z.enum([
  "unsupported_claim",
  "weak_conclusion",
  "unstated_assumption",
  "logical_fallacy",
  "overgeneralization",
]);
export type LogicWeaknessType = z.infer<typeof LogicWeaknessTypeSchema>;

export const LogicFindingSchema = BaseFindingSchema.extend({
  type: z.literal("logic"),
  weaknessType: LogicWeaknessTypeSchema,
  claimText: z.string(),
});
export type LogicFinding = z.infer<typeof LogicFindingSchema>;

export const LogicAnalysisSchema = z.object({
  metadata: AnalysisMetadataSchema,
  findings: z.array(LogicFindingSchema),
});
export type LogicAnalysis = z.infer<typeof LogicAnalysisSchema>;
