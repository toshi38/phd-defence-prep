import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { parseMarkdownThesis } from "./extractor.js";
import type { Section, ThesisStructure } from "../types.js";

const fixturePath = join(__dirname, "../../../test/fixtures/sample.md");

function loadFixture(): string {
  return readFileSync(fixturePath, "utf-8");
}

describe("parseMarkdownThesis", () => {
  it("returns success=true with sections array for valid markdown", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sections.length).toBeGreaterThan(0);
    }
  });

  it("produces correct heading hierarchy (depth 1, 2, 3)", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const depths = new Set(result.data.sections.map((s) => s.depth));
    expect(depths.has(1)).toBe(true);
    expect(depths.has(2)).toBe(true);
    expect(depths.has(3)).toBe(true);
  });

  it("includes text content between headings, not just headings", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const intro = result.data.sections.find((s) => s.number === "Chapter 1");
    expect(intro).toBeDefined();
    expect(intro!.content).toContain("background and motivation");
  });

  it("preserves GFM tables in section content (pipe characters present)", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const theoreticalFramework = result.data.sections.find(
      (s) => s.number === "2.1"
    );
    expect(theoreticalFramework).toBeDefined();
    expect(theoreticalFramework!.content).toContain("|");
    expect(theoreticalFramework!.content).toContain("Smith");
    expect(theoreticalFramework!.content).toContain("2020");
  });

  it("extracts GFM footnotes into the section's footnotes array", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const empirical = result.data.sections.find((s) => s.number === "2.2");
    expect(empirical).toBeDefined();
    expect(empirical!.footnotes.length).toBeGreaterThan(0);
    expect(empirical!.footnotes[0].number).toBe(1);
    expect(empirical!.footnotes[0].text).toContain("Brown");
  });

  it("extracts references section into ThesisStructure.references array", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.references.length).toBe(3);
    const allRefs = result.data.references.join(" ");
    expect(allRefs).toContain("Brown");
    expect(allRefs).toContain("Jones");
    expect(allRefs).toContain("Smith");
  });

  it("preserves original thesis numbering (e.g., '1.1', '2.1', '3.2.1')", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const numbers = result.data.sections.map((s) => s.number);
    expect(numbers).toContain("1.1");
    expect(numbers).toContain("2.1");
    expect(numbers).toContain("3.2.1");
  });

  it("sets parent/child relationships correctly", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    // Chapter 1 should have children 1.1 and 1.2
    const ch1 = result.data.sections.find((s) => s.number === "Chapter 1");
    expect(ch1).toBeDefined();
    expect(ch1!.parent).toBeNull();
    const ch1ChildSections = result.data.sections.filter(
      (s) => s.parent === ch1!.id
    );
    const ch1ChildNumbers = ch1ChildSections.map((s) => s.number);
    expect(ch1ChildNumbers).toContain("1.1");
    expect(ch1ChildNumbers).toContain("1.2");

    // Section 1.2 should have child 1.2.1
    const s12 = result.data.sections.find((s) => s.number === "1.2");
    expect(s12).toBeDefined();
    const s12ChildSections = result.data.sections.filter(
      (s) => s.parent === s12!.id
    );
    expect(s12ChildSections.map((s) => s.number)).toContain("1.2.1");
  });

  it("computes wordCount for each section", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    for (const section of result.data.sections) {
      expect(section.wordCount).toBeGreaterThan(0);
    }
  });

  it("section 1.1 (Background) has title 'Background'", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const bg = result.data.sections.find((s) => s.number === "1.1");
    expect(bg).toBeDefined();
    expect(bg!.title).toBe("Background");
  });

  it("returns success=false with descriptive error for empty input", () => {
    const result = parseMarkdownThesis("", "empty.md");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBeTruthy();
      expect(result.error.length).toBeGreaterThan(0);
    }
  });

  it("returns success=false for undefined/null-like input", () => {
    const result = parseMarkdownThesis(
      undefined as unknown as string,
      "bad.md"
    );
    expect(result.success).toBe(false);
  });

  it("sets metadata correctly", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.metadata.format).toBe("markdown");
    expect(result.data.metadata.totalPages).toBeNull();
    expect(result.data.metadata.totalSections).toBeGreaterThan(0);
    expect(result.data.metadata.parsedAt).toBeTruthy();
    // Title should be extracted from first h1
    expect(result.data.metadata.title).toBe("Chapter 1: Introduction");
  });

  it("removes references section from sections array", () => {
    const content = loadFixture();
    const result = parseMarkdownThesis(content, "sample.md");
    expect(result.success).toBe(true);
    if (!result.success) return;

    const refSection = result.data.sections.find(
      (s) => s.title.toLowerCase().includes("references")
    );
    expect(refSection).toBeUndefined();
  });

  it("handles markdown with no headings gracefully", () => {
    const content = "Just some plain text without any headings.";
    const result = parseMarkdownThesis(content, "no-headings.md");
    // Should either succeed with a preamble section or fail gracefully
    if (result.success) {
      expect(result.data.sections.length).toBeGreaterThanOrEqual(0);
    } else {
      expect(result.error.length).toBeGreaterThan(0);
    }
  });
});
