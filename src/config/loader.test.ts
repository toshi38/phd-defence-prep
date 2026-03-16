import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { loadConfig, validateConfig } from "./loader.js";

describe("loadConfig", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "config-test-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("returns success with data for a valid YAML file", () => {
    const configPath = join(tmpDir, "config.yaml");
    writeFileSync(
      configPath,
      `
thesis:
  path: ./thesis.pdf
opponents:
  - name: Prof. Jane Smith
    role: primary
`
    );
    const result = loadConfig(configPath);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.thesis.path).toBe("./thesis.pdf");
      expect(result.data.opponents[0].name).toBe("Prof. Jane Smith");
    }
  });

  it("returns error containing 'not found' for nonexistent file", () => {
    const result = loadConfig(join(tmpDir, "nonexistent.yaml"));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.toLowerCase()).toContain("not found");
    }
  });

  it("returns error containing 'YAML' or 'parse' for invalid YAML syntax", () => {
    const configPath = join(tmpDir, "bad.yaml");
    writeFileSync(configPath, ":\n  invalid: [yaml\n  broken: {");
    const result = loadConfig(configPath);
    expect(result.success).toBe(false);
    if (!result.success) {
      const lower = result.error.toLowerCase();
      expect(lower.includes("yaml") || lower.includes("parse")).toBe(true);
    }
  });

  it("returns error containing field path for valid YAML but invalid schema", () => {
    const configPath = join(tmpDir, "invalid-schema.yaml");
    writeFileSync(
      configPath,
      `
thesis:
  path: ./thesis.pdf
opponents:
  - role: secondary
`
    );
    const result = loadConfig(configPath);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.toLowerCase()).toContain("opponent");
    }
  });
});

describe("validateConfig", () => {
  it("returns success for a valid parsed object", () => {
    const valid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [{ name: "Prof. Jane Smith", role: "primary" }],
    };
    const result = validateConfig(valid);
    expect(result.success).toBe(true);
  });

  it("returns human-readable error messages for invalid parsed object", () => {
    const invalid = {
      thesis: {},
      opponents: [],
    };
    const result = validateConfig(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
      // Each error should be a human-readable string with path info
      for (const err of result.errors) {
        expect(typeof err).toBe("string");
      }
    }
  });
});
