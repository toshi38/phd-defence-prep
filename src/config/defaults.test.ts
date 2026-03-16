import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import {
  DEFAULT_STATUS,
  DEFENCE_DIRS,
  DEFAULT_CONFIG_PATH,
  createDefenceDirectories,
} from "./defaults.js";

describe("DEFAULT_STATUS", () => {
  it("has version '1.0', config_valid false, thesis_parsed false, and all analyses 'pending'", () => {
    expect(DEFAULT_STATUS.version).toBe("1.0");
    expect(DEFAULT_STATUS.config_valid).toBe(false);
    expect(DEFAULT_STATUS.thesis_parsed).toBe(false);
    expect(DEFAULT_STATUS.analyses.methodology).toBe("pending");
    expect(DEFAULT_STATUS.analyses.literature).toBe("pending");
    expect(DEFAULT_STATUS.analyses.logic).toBe("pending");
    expect(DEFAULT_STATUS.analyses.overlap).toBe("pending");
    expect(DEFAULT_STATUS.questions_generated).toBe(false);
    expect(DEFAULT_STATUS.mock_sessions).toEqual([]);
  });
});

describe("DEFENCE_DIRS", () => {
  it("contains 'thesis', 'opponent', 'analysis', 'mock-sessions'", () => {
    expect(DEFENCE_DIRS).toContain("thesis");
    expect(DEFENCE_DIRS).toContain("opponent");
    expect(DEFENCE_DIRS).toContain("analysis");
    expect(DEFENCE_DIRS).toContain("mock-sessions");
  });
});

describe("DEFAULT_CONFIG_PATH", () => {
  it("equals 'defence-config.yaml'", () => {
    expect(DEFAULT_CONFIG_PATH).toBe("defence-config.yaml");
  });
});

describe("createDefenceDirectories", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "defence-test-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("creates .defence/ with all subdirectories and status.json", () => {
    createDefenceDirectories(tmpDir);

    const defenceDir = join(tmpDir, ".defence");
    expect(existsSync(defenceDir)).toBe(true);

    for (const dir of DEFENCE_DIRS) {
      expect(existsSync(join(defenceDir, dir))).toBe(true);
    }

    const statusPath = join(defenceDir, "status.json");
    expect(existsSync(statusPath)).toBe(true);
  });

  it("writes status.json containing DEFAULT_STATUS structure with timestamps", () => {
    createDefenceDirectories(tmpDir);

    const statusPath = join(tmpDir, ".defence", "status.json");
    const status = JSON.parse(readFileSync(statusPath, "utf-8"));

    expect(status.version).toBe("1.0");
    expect(status.config_valid).toBe(false);
    expect(status.thesis_parsed).toBe(false);
    expect(status.analyses.methodology).toBe("pending");
    expect(status.created).toBeTruthy();
    expect(status.last_updated).toBeTruthy();
    // Timestamps should be ISO strings
    expect(new Date(status.created).toISOString()).toBe(status.created);
  });
});
