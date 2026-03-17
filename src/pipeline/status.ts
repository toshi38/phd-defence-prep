import { existsSync } from "fs";
import { join } from "path";
import { loadConfig } from "../config/loader.js";
import { DEFENCE_DIR, DEFAULT_CONFIG_PATH } from "../config/defaults.js";
import { opponentSlug } from "../opponent/slug.js";

export interface StageStatus {
  stage: string;
  status: "complete" | "pending";
  detail: string;
}

export interface PipelineState {
  configValid: boolean;
  configError: string | null;
  stages: StageStatus[];
  nextStage: string | null;
  allComplete: boolean;
}

const ANALYSIS_TYPES = ["methodology", "literature", "logic", "overlap"] as const;

export function readPipelineStatus(basePath: string): PipelineState {
  const configResult = loadConfig(join(basePath, DEFAULT_CONFIG_PATH));

  if (!configResult.success) {
    return {
      configValid: false,
      configError: configResult.error,
      stages: [],
      nextStage: null,
      allComplete: false,
    };
  }

  const config = configResult.data;
  const stages: StageStatus[] = [];

  // 1. thesis_parsing
  const thesisFile = join(basePath, DEFENCE_DIR, "thesis", "thesis.json");
  const thesisParsed = existsSync(thesisFile);
  stages.push({
    stage: "thesis_parsing",
    status: thesisParsed ? "complete" : "pending",
    detail: thesisParsed ? "thesis.json exists" : "Thesis not yet parsed",
  });

  // 2. opponent_research:{slug} for each opponent
  for (const opponent of config.opponents) {
    const slug = opponentSlug(opponent.name);
    const profileFile = join(
      basePath,
      DEFENCE_DIR,
      "opponent",
      slug,
      "opponent-profile.json"
    );
    const profileExists = existsSync(profileFile);
    stages.push({
      stage: `opponent_research:${slug}`,
      status: profileExists ? "complete" : "pending",
      detail: profileExists
        ? `${opponent.name} profile complete`
        : `${opponent.name} research pending`,
    });
  }

  // 3. analysis:{type} for each analysis type
  for (const type of ANALYSIS_TYPES) {
    const analysisFile = join(
      basePath,
      DEFENCE_DIR,
      "analysis",
      type,
      `${type}-analysis.json`
    );
    const analysisExists = existsSync(analysisFile);
    stages.push({
      stage: `analysis:${type}`,
      status: analysisExists ? "complete" : "pending",
      detail: analysisExists
        ? `${type} analysis complete`
        : `${type} analysis pending`,
    });
  }

  // 4. question_prediction
  const questionsFile = join(
    basePath,
    DEFENCE_DIR,
    "analysis",
    "questions",
    "predicted-questions.json"
  );
  const questionsExist = existsSync(questionsFile);
  stages.push({
    stage: "question_prediction",
    status: questionsExist ? "complete" : "pending",
    detail: questionsExist
      ? "Questions generated"
      : "Question prediction pending",
  });

  // Compute nextStage and allComplete
  const nextStage = stages.find((s) => s.status === "pending")?.stage ?? null;
  const allComplete = stages.every((s) => s.status === "complete");

  return {
    configValid: true,
    configError: null,
    stages,
    nextStage,
    allComplete,
  };
}
