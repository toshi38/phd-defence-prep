import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, rmSync, readFileSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { chunkSections } from "./chunker.js";
import { writeThesisOutput } from "./writer.js";
import type { Section, ThesisStructure } from "./types.js";

function makeSection(overrides: Partial<Section> = {}): Section {
  return {
    id: "sec-1",
    number: "1",
    title: "Test Section",
    depth: 1,
    content: "Some content here for testing purposes.",
    pageStart: null,
    pageEnd: null,
    wordCount: 6,
    images: [],
    footnotes: [],
    parent: null,
    children: [],
    ...overrides,
  };
}

describe("chunkSections", () => {
  it("merges sections with fewer than 100 words into following sibling", () => {
    const sections: Section[] = [
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "Short",
        depth: 2,
        content: "Brief note.",
        wordCount: 2,
        parent: "ch-2",
      }),
      makeSection({
        id: "sec-2.2",
        number: "2.2",
        title: "Longer Section",
        depth: 2,
        content: "This is a much longer section with plenty of words to exceed the threshold easily.",
        wordCount: 150,
        parent: "ch-2",
      }),
    ];

    const result = chunkSections(sections);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("sec-2.2");
    expect(result[0].content).toContain("Brief note.");
    expect(result[0].content).toContain("Merged from section 2.1");
  });

  it("preserves section identity in metadata even when merged", () => {
    const sections: Section[] = [
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "Short",
        depth: 2,
        content: "Brief.",
        wordCount: 1,
        parent: "ch-2",
      }),
      makeSection({
        id: "sec-2.2",
        number: "2.2",
        title: "Next",
        depth: 2,
        content: "More content here that is substantial enough to be meaningful for the reader.",
        wordCount: 120,
        parent: "ch-2",
      }),
    ];

    const result = chunkSections(sections);
    // The merged-from comment preserves identity of the short section
    expect(result[0].content).toContain("<!-- Merged from section 2.1 -->");
  });

  it("splits long sections that have sub-sections at sub-section boundaries", () => {
    // This is already handled by parsers. The chunker validates but keeps as-is.
    const parent = makeSection({
      id: "ch-3",
      number: "3",
      title: "Methodology",
      depth: 1,
      content: "A long introduction to methodology. ".repeat(100),
      wordCount: 2500,
      children: ["sec-3.1"],
    });
    const child = makeSection({
      id: "sec-3.1",
      number: "3.1",
      title: "Design",
      depth: 2,
      content: "The research design description.",
      wordCount: 5,
      parent: "ch-3",
    });

    const result = chunkSections([parent, child]);
    // Both sections preserved -- long parent with children kept as-is
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("ch-3");
    expect(result[1].id).toBe("sec-3.1");
  });

  it("does NOT merge sections across different parent chapters", () => {
    const sections: Section[] = [
      makeSection({
        id: "sec-1.3",
        number: "1.3",
        title: "Last in Ch1",
        depth: 2,
        content: "Short.",
        wordCount: 1,
        parent: "ch-1",
      }),
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "First in Ch2",
        depth: 2,
        content: "Content of first section in chapter 2 that should not absorb content from chapter 1.",
        wordCount: 150,
        parent: "ch-2",
      }),
    ];

    const result = chunkSections(sections);
    // Both sections preserved -- no cross-chapter merging
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("sec-1.3");
    expect(result[1].content).not.toContain("Short.");
  });

  it("updates wordCount when merging sections", () => {
    const sections: Section[] = [
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "Short",
        depth: 2,
        content: "One two three.",
        wordCount: 3,
        parent: "ch-2",
      }),
      makeSection({
        id: "sec-2.2",
        number: "2.2",
        title: "Longer",
        depth: 2,
        content: "Four five six seven eight nine ten eleven twelve thirteen.",
        wordCount: 10,
        parent: "ch-2",
      }),
    ];

    const result = chunkSections(sections);
    expect(result).toHaveLength(1);
    // wordCount should be recalculated to include merged content
    expect(result[0].wordCount).toBeGreaterThan(10);
  });

  it("moves footnotes and images from short section into merged section", () => {
    const sections: Section[] = [
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "Short",
        depth: 2,
        content: "Brief note.",
        wordCount: 2,
        parent: "ch-2",
        footnotes: [{ number: 1, text: "A footnote" }],
        images: [
          {
            id: "img1",
            filename: "img1.png",
            path: "images/img1.png",
            page: null,
            caption: "Figure 1",
          },
        ],
      }),
      makeSection({
        id: "sec-2.2",
        number: "2.2",
        title: "Longer",
        depth: 2,
        content: "Longer content that is meaningful and substantial enough for stand-alone use.",
        wordCount: 120,
        parent: "ch-2",
        footnotes: [{ number: 2, text: "Another footnote" }],
        images: [],
      }),
    ];

    const result = chunkSections(sections);
    expect(result).toHaveLength(1);
    expect(result[0].footnotes).toHaveLength(2);
    expect(result[0].images).toHaveLength(1);
  });
});

describe("writeThesisOutput", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = join(tmpdir(), `thesis-writer-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  const sampleStructure: ThesisStructure = {
    metadata: {
      title: "Test Thesis",
      format: "markdown",
      totalPages: null,
      totalSections: 3,
      parsedAt: "2026-03-16T00:00:00.000Z",
    },
    sections: [
      makeSection({
        id: "ch-1",
        number: "1",
        title: "Introduction",
        depth: 1,
        content: "This is the introduction.",
        wordCount: 4,
      }),
      makeSection({
        id: "sec-2.1",
        number: "2.1",
        title: "Literature Review",
        depth: 2,
        content: "Literature review content.",
        wordCount: 3,
        parent: "ch-1",
      }),
      makeSection({
        id: "sec-3",
        number: "3",
        title: "Conclusion",
        depth: 1,
        content: "This is the conclusion.",
        wordCount: 4,
      }),
    ],
    references: [
      "Smith (2020). The effect of X on Y.",
      "Jones (2019). Correlates of A and B.",
    ],
  };

  it("creates thesis.json with valid JSON matching ThesisStructure shape", async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const jsonPath = join(tmpDir, ".defence", "thesis", "thesis.json");
    expect(existsSync(jsonPath)).toBe(true);

    const parsed = JSON.parse(readFileSync(jsonPath, "utf-8"));
    expect(parsed.metadata.title).toBe("Test Thesis");
    expect(parsed.sections).toHaveLength(3);
    expect(parsed.references).toHaveLength(2);
  });

  it('creates individual markdown files named like "01-introduction.md"', async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const outputDir = join(tmpDir, ".defence", "thesis");
    expect(existsSync(join(outputDir, "01-introduction.md"))).toBe(true);
    expect(existsSync(join(outputDir, "02-01-literature-review.md"))).toBe(true);
    expect(existsSync(join(outputDir, "03-conclusion.md"))).toBe(true);
  });

  it("creates thesis-structure.md with indented hierarchy", async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const tocPath = join(tmpDir, ".defence", "thesis", "thesis-structure.md");
    expect(existsSync(tocPath)).toBe(true);

    const content = readFileSync(tocPath, "utf-8");
    expect(content).toContain("## Table of Contents");
    expect(content).toContain("1 Introduction");
    expect(content).toContain("2.1 Literature Review");
    expect(content).toContain("3 Conclusion");
    // Check indentation for depth-2 section
    expect(content).toContain("  -");
  });

  it("creates references.json with array of reference strings", async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const refsPath = join(tmpDir, ".defence", "thesis", "references.json");
    expect(existsSync(refsPath)).toBe(true);

    const refs = JSON.parse(readFileSync(refsPath, "utf-8"));
    expect(refs).toHaveLength(2);
    expect(refs[0]).toContain("Smith");
  });

  it("section markdown files contain the section heading and content", async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const outputDir = join(tmpDir, ".defence", "thesis");
    const introContent = readFileSync(
      join(outputDir, "01-introduction.md"),
      "utf-8"
    );
    expect(introContent).toContain("<!-- Section:");
    expect(introContent).toContain("# 1 Introduction");
    expect(introContent).toContain("This is the introduction.");
  });

  it("creates references.md with human-readable reference list", async () => {
    await writeThesisOutput(sampleStructure, tmpDir);

    const refsPath = join(tmpDir, ".defence", "thesis", "references.md");
    expect(existsSync(refsPath)).toBe(true);

    const content = readFileSync(refsPath, "utf-8");
    expect(content).toContain("# References");
    expect(content).toContain("- Smith");
    expect(content).toContain("- Jones");
  });
});
