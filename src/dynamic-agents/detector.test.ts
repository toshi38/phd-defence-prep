import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { gatherDetectorInputs } from "./detector.js";

describe("gatherDetectorInputs", () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "detector-test-"));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    tmpDirs.length = 0;
  });

  it("returns success: false when thesis.json does not exist", () => {
    const base = makeTmpDir();
    const result = gatherDetectorInputs(base);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Thesis not yet parsed");
    }
  });

  it("returns success: true with thesis data when thesis.json exists", () => {
    const base = makeTmpDir();
    const thesisDir = join(base, ".defence", "thesis");
    mkdirSync(thesisDir, { recursive: true });

    const thesis = {
      metadata: { title: "Test Thesis", format: "pdf", totalPages: 100, totalSections: 5, parsedAt: "2026-01-01" },
      sections: [{ id: "sec-1", title: "Intro", content: "Hello" }],
      references: [],
    };
    writeFileSync(join(thesisDir, "thesis.json"), JSON.stringify(thesis), "utf-8");

    const result = gatherDetectorInputs(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.thesis).toEqual(thesis);
    }
  });

  it("includes existing analysis outputs when present", () => {
    const base = makeTmpDir();
    const thesisDir = join(base, ".defence", "thesis");
    mkdirSync(thesisDir, { recursive: true });

    const thesis = { metadata: { title: "T" }, sections: [], references: [] };
    writeFileSync(join(thesisDir, "thesis.json"), JSON.stringify(thesis), "utf-8");

    // Create methodology analysis
    const methDir = join(base, ".defence", "analysis", "methodology");
    mkdirSync(methDir, { recursive: true });
    const methAnalysis = { metadata: { analysisType: "methodology" }, findings: [] };
    writeFileSync(join(methDir, "methodology-analysis.json"), JSON.stringify(methAnalysis), "utf-8");

    // Create literature analysis
    const litDir = join(base, ".defence", "analysis", "literature");
    mkdirSync(litDir, { recursive: true });
    const litAnalysis = { metadata: { analysisType: "literature" }, findings: [] };
    writeFileSync(join(litDir, "literature-analysis.json"), JSON.stringify(litAnalysis), "utf-8");

    const result = gatherDetectorInputs(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.existingFindings).toHaveProperty("methodology");
      expect(result.data.existingFindings).toHaveProperty("literature");
      expect(result.data.existingFindings).not.toHaveProperty("logic");
      expect(result.data.existingFindings).not.toHaveProperty("overlap");
    }
  });

  it("returns empty existingFindings when no analysis files exist", () => {
    const base = makeTmpDir();
    const thesisDir = join(base, ".defence", "thesis");
    mkdirSync(thesisDir, { recursive: true });

    const thesis = { metadata: { title: "T" }, sections: [], references: [] };
    writeFileSync(join(thesisDir, "thesis.json"), JSON.stringify(thesis), "utf-8");

    const result = gatherDetectorInputs(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.existingFindings).toEqual({});
    }
  });

  it("sets opponentDir to correct path", () => {
    const base = makeTmpDir();
    const thesisDir = join(base, ".defence", "thesis");
    mkdirSync(thesisDir, { recursive: true });

    const thesis = { metadata: { title: "T" }, sections: [], references: [] };
    writeFileSync(join(thesisDir, "thesis.json"), JSON.stringify(thesis), "utf-8");

    const result = gatherDetectorInputs(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.opponentDir).toBe(join(base, ".defence", "opponent"));
    }
  });
});
