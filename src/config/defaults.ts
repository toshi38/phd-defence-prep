import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

export const DEFAULT_CONFIG_PATH = "defence-config.yaml";

export const DEFENCE_DIR = ".defence";

export const DEFENCE_DIRS = [
  "thesis",
  "opponent",
  "analysis",
  "mock-sessions",
] as const;

export const DEFAULT_STATUS = {
  version: "1.0",
  created: "",
  last_updated: "",
  config_valid: false,
  thesis_parsed: false,
  opponents: {} as Record<string, unknown>,
  analyses: {
    methodology: "pending",
    literature: "pending",
    logic: "pending",
    overlap: "pending",
  },
  questions_generated: false,
  mock_sessions: [] as unknown[],
};

export function getDefaultStatus(): typeof DEFAULT_STATUS {
  const now = new Date().toISOString();
  return {
    ...DEFAULT_STATUS,
    opponents: {},
    analyses: { ...DEFAULT_STATUS.analyses },
    mock_sessions: [],
    created: now,
    last_updated: now,
  };
}

export function createDefenceDirectories(basePath: string): void {
  const defenceDir = join(basePath, DEFENCE_DIR);

  // Create the .defence directory and all subdirectories
  mkdirSync(defenceDir, { recursive: true });
  for (const dir of DEFENCE_DIRS) {
    mkdirSync(join(defenceDir, dir), { recursive: true });
  }

  // Write status.json with timestamps filled in
  const status = getDefaultStatus();
  writeFileSync(
    join(defenceDir, "status.json"),
    JSON.stringify(status, null, 2) + "\n",
    "utf-8"
  );
}
