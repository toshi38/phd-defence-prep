/**
 * Topic detector input gatherer.
 * Reads thesis.json and existing analysis outputs for LLM-based topic detection.
 */

import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { DEFENCE_DIR } from "../config/defaults.js";

/** Shape of the data gathered for the LLM topic detector */
export interface DetectorInputData {
  thesis: unknown;
  existingFindings: Record<string, unknown>;
  opponentDir: string;
}

/**
 * Gather inputs for LLM-based topic detection.
 *
 * Reads thesis.json (required) and any existing analysis outputs (optional)
 * to provide context for the topic detection prompt.
 */
export function gatherDetectorInputs(
  basePath: string
):
  | { success: true; data: DetectorInputData }
  | { success: false; error: string } {
  try {
    const thesisPath = join(basePath, DEFENCE_DIR, "thesis", "thesis.json");

    if (!existsSync(thesisPath)) {
      return {
        success: false,
        error: "Thesis not yet parsed. Run thesis parsing first.",
      };
    }

    const thesis = JSON.parse(readFileSync(thesisPath, "utf-8"));

    const analysisTypes = ["methodology", "literature", "logic", "overlap"] as const;
    const existingFindings: Record<string, unknown> = {};

    for (const type of analysisTypes) {
      const analysisPath = join(
        basePath,
        DEFENCE_DIR,
        "analysis",
        type,
        `${type}-analysis.json`
      );
      if (existsSync(analysisPath)) {
        existingFindings[type] = JSON.parse(
          readFileSync(analysisPath, "utf-8")
        );
      }
    }

    return {
      success: true,
      data: {
        thesis,
        existingFindings,
        opponentDir: join(basePath, DEFENCE_DIR, "opponent"),
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}
