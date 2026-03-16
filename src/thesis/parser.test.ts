import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
} from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { detectFormat, parseThesis } from "./parser.js";

describe("detectFormat", () => {
  it("returns 'pdf' for .pdf extension", () => {
    const result = detectFormat("thesis.pdf");
    expect(result).toBe("pdf");
  });

  it("returns 'markdown' for .md extension", () => {
    const result = detectFormat("thesis.md");
    expect(result).toBe("markdown");
  });

  it("returns 'markdown' for .markdown extension", () => {
    const result = detectFormat("thesis.markdown");
    expect(result).toBe("markdown");
  });

  it('returns error for .tex with v2 guidance message containing "LaTeX"', () => {
    const result = detectFormat("thesis.tex");
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toContain("LaTeX");
    expect((result as { error: string }).error).toContain("v2");
  });

  it('returns error for .docx with v2 guidance message containing "Word"', () => {
    const result = detectFormat("thesis.docx");
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toContain("Word");
    expect((result as { error: string }).error).toContain("v2");
  });

  it('returns error for unknown extension with "Unsupported" message', () => {
    const result = detectFormat("thesis.xyz");
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toContain("Unsupported");
  });

  it("prefers config format over file extension when config format is set", () => {
    // Config says pdf but file is .md -- config should win
    const result = detectFormat("thesis.md", "pdf");
    expect(result).toBe("pdf");
  });

  it("returns error when config format is unsupported", () => {
    const result = detectFormat("thesis.md", "latex");
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toContain("LaTeX");
  });
});

describe("parseThesis", () => {
  let tmpDir: string;
  const sampleMdPath = join(
    process.cwd(),
    "test",
    "fixtures",
    "sample.md"
  );

  beforeEach(() => {
    tmpDir = join(tmpdir(), `thesis-parser-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
    mkdirSync(join(tmpDir, ".defence"), { recursive: true });

    // Create a default status.json
    writeFileSync(
      join(tmpDir, ".defence", "status.json"),
      JSON.stringify({
        version: "1.0",
        created: new Date().toISOString(),
        last_updated: new Date().toISOString(),
        config_valid: true,
        thesis_parsed: false,
        opponents: {},
        analyses: {
          methodology: "pending",
          literature: "pending",
          logic: "pending",
          overlap: "pending",
        },
        questions_generated: false,
        mock_sessions: [],
      }),
      "utf-8"
    );
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  function createConfig(thesisPath: string, format?: string): void {
    const formatLine = format ? `  format: ${format}\n` : "";
    const config = `thesis:\n  path: ${thesisPath}\n${formatLine}opponents:\n  - name: "Prof. Smith"\n    role: primary\n`;
    writeFileSync(join(tmpDir, "defence-config.yaml"), config, "utf-8");
  }

  it("with sample.md config produces ThesisStructure with sections", async () => {
    // Copy sample.md to tmp dir
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd);

    const result = await parseThesis(join(tmpDir, "defence-config.yaml"));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sections.length).toBeGreaterThan(0);
      expect(result.data.metadata.format).toBe("markdown");
    }
  });

  it("writes thesis.json to .defence/thesis/", async () => {
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd);

    await parseThesis(join(tmpDir, "defence-config.yaml"));

    const jsonPath = join(tmpDir, ".defence", "thesis", "thesis.json");
    expect(existsSync(jsonPath)).toBe(true);
    const data = JSON.parse(readFileSync(jsonPath, "utf-8"));
    expect(data.metadata).toBeDefined();
    expect(data.sections).toBeDefined();
  });

  it("writes section markdown files to .defence/thesis/", async () => {
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd);

    await parseThesis(join(tmpDir, "defence-config.yaml"));

    const outputDir = join(tmpDir, ".defence", "thesis");
    // Check at least one section file exists
    const introPath = join(outputDir, "01-introduction.md");
    expect(existsSync(introPath)).toBe(true);
    const content = readFileSync(introPath, "utf-8");
    expect(content).toContain("<!-- Section:");
  });

  it("writes thesis-structure.md to .defence/thesis/", async () => {
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd);

    await parseThesis(join(tmpDir, "defence-config.yaml"));

    const tocPath = join(tmpDir, ".defence", "thesis", "thesis-structure.md");
    expect(existsSync(tocPath)).toBe(true);
    const content = readFileSync(tocPath, "utf-8");
    expect(content).toContain("## Table of Contents");
  });

  it("updates .defence/status.json with thesis_parsed: true", async () => {
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd);

    await parseThesis(join(tmpDir, "defence-config.yaml"));

    const statusPath = join(tmpDir, ".defence", "status.json");
    const status = JSON.parse(readFileSync(statusPath, "utf-8"));
    expect(status.thesis_parsed).toBe(true);
  });

  it("with non-existent file returns success=false with file not found error", async () => {
    createConfig(join(tmpDir, "nonexistent.md"));

    const result = await parseThesis(join(tmpDir, "defence-config.yaml"));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("not found");
    }
  });

  it("with invalid config path returns success=false", async () => {
    const result = await parseThesis(
      join(tmpDir, "nonexistent-config.yaml")
    );
    expect(result.success).toBe(false);
  });

  it("with format=latex in config returns success=false with v2 message", async () => {
    const localMd = join(tmpDir, "thesis.md");
    copyFileSync(sampleMdPath, localMd);
    createConfig(localMd, "latex");

    const result = await parseThesis(join(tmpDir, "defence-config.yaml"));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("LaTeX");
    }
  });
});
