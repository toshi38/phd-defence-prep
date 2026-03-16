import { z } from "zod";

export const OpponentSchema = z.object({
  name: z.string().min(1, "Opponent name is required"),
  role: z.enum(["primary", "secondary"]).default("secondary"),
  institution: z.string().optional(),
  orcid: z
    .string()
    .regex(
      /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/,
      "Invalid ORCID format (expected XXXX-XXXX-XXXX-XXXX)"
    )
    .optional(),
  links: z.array(z.string().url("Invalid URL format")).optional(),
  known_papers: z.array(z.string()).optional(),
});

export const ThesisSchema = z.object({
  path: z.string().min(1, "Thesis file path is required"),
  format: z.enum(["pdf", "markdown", "latex", "docx"]).optional(),
  title: z.string().optional(),
  field: z.string().optional(),
});

export const ApiKeysSchema = z.object({
  ncbi_api_key: z.string().optional(),
  semantic_scholar_api_key: z.string().optional(),
});

export const DefenceConfigSchema = z.object({
  thesis: ThesisSchema,
  opponents: z
    .array(OpponentSchema)
    .min(1, "At least one opponent is required")
    .refine(
      (arr) => arr.filter((o) => o.role === "primary").length >= 1,
      "At least one opponent must have role: primary"
    ),
  api_keys: ApiKeysSchema.optional(),
});

export type DefenceConfig = z.infer<typeof DefenceConfigSchema>;
