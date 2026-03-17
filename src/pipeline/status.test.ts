import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import * as yaml from "js-yaml";
import { readPipelineStatus } from "./status.js";

function writeValidConfig(tmpDir: string, opponents?: Array<{ name: string; role: string }>): void {
  const config = {
    thesis: { path: "thesis.pdf" },
    opponents: opponents ?? [{ name: "Prof. Jane Smith", role: "primary" }],
  };
  writeFileSync(join(tmpDir, "defence-config.yaml"), yaml.dump(config), "utf-8");
}

function createOutputFile(tmpDir: string, ...pathParts: string[]): void {
  const filePath = join(tmpDir, ".defence", ...pathParts);
  const dir = filePath.substring(0, filePath.lastIndexOf("/"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(filePath, JSON.stringify({ stub: true }), "utf-8");
}

describe("readPipelineStatus", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "pipeline-test-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("returns configValid=false when defence-config.yaml does not exist", () => {
    const result = readPipelineStatus(tmpDir);
    expect(result.configValid).toBe(false);
    expect(result.configError).toBeTruthy();
    expect(result.stages).toEqual([]);
    expect(result.nextStage).toBeNull();
    expect(result.allComplete).toBe(false);
  });

  it("returns configValid=false with error string when config has invalid YAML", () => {
    writeFileSync(join(tmpDir, "defence-config.yaml"), ":\n  invalid: [yaml\n  broken: {");
    const result = readPipelineStatus(tmpDir);
    expect(result.configValid).toBe(false);
    expect(result.configError).toBeTruthy();
    expect(typeof result.configError).toBe("string");
    expect(result.stages).toEqual([]);
  });

  it("returns all stages as pending when config is valid but .defence/ is empty", () => {
    writeValidConfig(tmpDir);
    const result = readPipelineStatus(tmpDir);
    expect(result.configValid).toBe(true);
    expect(result.configError).toBeNull();
    // Should have: thesis_parsing, opponent_research:prof-jane-smith, 4 analyses, question_prediction = 7
    expect(result.stages.length).toBe(7);
    expect(result.stages.every(s => s.status === "pending")).toBe(true);
  });

  it("returns thesis_parsing as complete when .defence/thesis/thesis.json exists", () => {
    writeValidConfig(tmpDir);
    createOutputFile(tmpDir, "thesis", "thesis.json");
    const result = readPipelineStatus(tmpDir);
    const thesisStage = result.stages.find(s => s.stage === "thesis_parsing");
    expect(thesisStage).toBeDefined();
    expect(thesisStage!.status).toBe("complete");
    expect(thesisStage!.detail).toContain("thesis.json");
  });

  it("returns opponent_research:{slug} as complete/pending based on file existence", () => {
    writeValidConfig(tmpDir, [
      { name: "Prof. Jane Smith", role: "primary" },
      { name: "Dr. Bob Jones", role: "secondary" },
    ]);
    // Only create profile for first opponent
    createOutputFile(tmpDir, "opponent", "prof-jane-smith", "opponent-profile.json");

    const result = readPipelineStatus(tmpDir);
    const jane = result.stages.find(s => s.stage === "opponent_research:prof-jane-smith");
    const bob = result.stages.find(s => s.stage === "opponent_research:dr-bob-jones");
    expect(jane).toBeDefined();
    expect(jane!.status).toBe("complete");
    expect(bob).toBeDefined();
    expect(bob!.status).toBe("pending");
  });

  it("returns analysis:{type} as complete for each type when analysis file exists", () => {
    writeValidConfig(tmpDir);
    const types = ["methodology", "literature", "logic", "overlap"];
    for (const type of types) {
      createOutputFile(tmpDir, "analysis", type, `${type}-analysis.json`);
    }
    const result = readPipelineStatus(tmpDir);
    for (const type of types) {
      const stage = result.stages.find(s => s.stage === `analysis:${type}`);
      expect(stage).toBeDefined();
      expect(stage!.status).toBe("complete");
    }
  });

  it("returns question_prediction as complete when predicted-questions.json exists", () => {
    writeValidConfig(tmpDir);
    createOutputFile(tmpDir, "analysis", "questions", "predicted-questions.json");
    const result = readPipelineStatus(tmpDir);
    const qStage = result.stages.find(s => s.stage === "question_prediction");
    expect(qStage).toBeDefined();
    expect(qStage!.status).toBe("complete");
    expect(qStage!.detail).toContain("Questions generated");
  });

  it("sets nextStage to the first pending stage in dependency order", () => {
    writeValidConfig(tmpDir);
    // thesis_parsing done, but opponent_research is not
    createOutputFile(tmpDir, "thesis", "thesis.json");
    const result = readPipelineStatus(tmpDir);
    expect(result.nextStage).toBe("opponent_research:prof-jane-smith");
  });

  it("sets allComplete=true only when every stage is complete", () => {
    writeValidConfig(tmpDir);
    // Complete all stages
    createOutputFile(tmpDir, "thesis", "thesis.json");
    createOutputFile(tmpDir, "opponent", "prof-jane-smith", "opponent-profile.json");
    createOutputFile(tmpDir, "analysis", "methodology", "methodology-analysis.json");
    createOutputFile(tmpDir, "analysis", "literature", "literature-analysis.json");
    createOutputFile(tmpDir, "analysis", "logic", "logic-analysis.json");
    createOutputFile(tmpDir, "analysis", "overlap", "overlap-analysis.json");
    createOutputFile(tmpDir, "analysis", "questions", "predicted-questions.json");

    const result = readPipelineStatus(tmpDir);
    expect(result.allComplete).toBe(true);
    expect(result.nextStage).toBeNull();
  });

  it("treats a stage as complete if the output file exists on disk even without status.json", () => {
    writeValidConfig(tmpDir);
    // No status.json exists, but thesis.json output file exists
    createOutputFile(tmpDir, "thesis", "thesis.json");
    const result = readPipelineStatus(tmpDir);
    const thesisStage = result.stages.find(s => s.stage === "thesis_parsing");
    expect(thesisStage).toBeDefined();
    expect(thesisStage!.status).toBe("complete");
  });

  it("handles multiple opponents -- each gets their own stage entry", () => {
    writeValidConfig(tmpDir, [
      { name: "Prof. Jane Smith", role: "primary" },
      { name: "Dr. Bob Jones", role: "secondary" },
      { name: "Prof. Alice Lee", role: "secondary" },
    ]);
    const result = readPipelineStatus(tmpDir);
    const opponentStages = result.stages.filter(s => s.stage.startsWith("opponent_research:"));
    expect(opponentStages.length).toBe(3);
    expect(opponentStages.map(s => s.stage)).toEqual([
      "opponent_research:prof-jane-smith",
      "opponent_research:dr-bob-jones",
      "opponent_research:prof-alice-lee",
    ]);
  });

  it("returns correct nextStage when thesis is done but not all opponents", () => {
    writeValidConfig(tmpDir, [
      { name: "Prof. Jane Smith", role: "primary" },
      { name: "Dr. Bob Jones", role: "secondary" },
    ]);
    createOutputFile(tmpDir, "thesis", "thesis.json");
    createOutputFile(tmpDir, "opponent", "prof-jane-smith", "opponent-profile.json");
    const result = readPipelineStatus(tmpDir);
    // Dr. Bob Jones opponent_research is first pending
    expect(result.nextStage).toBe("opponent_research:dr-bob-jones");
  });

  it("allComplete is false when any single stage is pending", () => {
    writeValidConfig(tmpDir);
    // Complete everything except question_prediction
    createOutputFile(tmpDir, "thesis", "thesis.json");
    createOutputFile(tmpDir, "opponent", "prof-jane-smith", "opponent-profile.json");
    createOutputFile(tmpDir, "analysis", "methodology", "methodology-analysis.json");
    createOutputFile(tmpDir, "analysis", "literature", "literature-analysis.json");
    createOutputFile(tmpDir, "analysis", "logic", "logic-analysis.json");
    createOutputFile(tmpDir, "analysis", "overlap", "overlap-analysis.json");
    // question_prediction NOT created
    const result = readPipelineStatus(tmpDir);
    expect(result.allComplete).toBe(false);
    expect(result.nextStage).toBe("question_prediction");
  });
});
