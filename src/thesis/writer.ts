import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import type { ThesisStructure, Section } from "./types.js";

/**
 * Generate a URL-safe slug from a section title.
 * Lowercase, spaces to hyphens, remove non-alphanumeric (except hyphens),
 * collapse multiple hyphens, truncate to 50 chars.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

/**
 * Generate a filename for a section markdown file.
 *
 * Uses the section number with dots replaced by hyphens as prefix:
 * - Section "1" -> "01-introduction.md"
 * - Section "2.1" -> "02-01-literature-review.md"
 * - Section "3.2.1" -> "03-02-01-survey-design.md"
 *
 * Falls back to zero-padded index if number is non-numeric.
 */
function sectionFilename(section: Section, index: number): string {
  const slug = slugify(section.title);

  // Try to use section number as prefix
  const numParts = section.number.match(/\d+/g);
  if (numParts && numParts.length > 0) {
    const prefix = numParts.map((n) => n.padStart(2, "0")).join("-");
    return `${prefix}-${slug}.md`;
  }

  // Fallback: use zero-padded index
  const paddedIndex = String(index + 1).padStart(2, "0");
  return `${paddedIndex}-${slug}.md`;
}

/**
 * Generate markdown content for an individual section file.
 */
function sectionToMarkdown(section: Section): string {
  const lines: string[] = [];

  // Metadata comment
  lines.push(
    `<!-- Section: ${section.number} | ID: ${section.id} | Words: ${section.wordCount} -->`
  );

  // Heading
  lines.push(`# ${section.number} ${section.title}`);
  lines.push("");

  // Content
  lines.push(section.content);

  // Footnotes
  if (section.footnotes.length > 0) {
    lines.push("");
    lines.push("---");
    lines.push("**Footnotes:**");
    for (const fn of section.footnotes) {
      lines.push(`[^${fn.number}]: ${fn.text}`);
    }
  }

  // Images
  if (section.images.length > 0) {
    lines.push("");
    lines.push("**Figures:**");
    for (const img of section.images) {
      const alt = img.caption ?? img.id;
      lines.push(`![${alt}](images/${img.filename})`);
    }
  }

  return lines.join("\n") + "\n";
}

/**
 * Write all thesis output files to the .defence/thesis/ directory.
 *
 * Creates:
 * - thesis.json: Complete parsed structure (canonical data for agents)
 * - Individual section markdown files: For human review
 * - thesis-structure.md: Table of contents with section hierarchy
 * - references.json: Extracted bibliography entries as JSON
 * - references.md: Human-readable reference list
 * - images/ directory: For extracted figures
 *
 * @param data - The complete parsed thesis structure
 * @param basePath - Project root (directory containing defence-config.yaml)
 */
export async function writeThesisOutput(
  data: ThesisStructure,
  basePath: string
): Promise<void> {
  const outputDir = join(basePath, ".defence", "thesis");
  const imagesDir = join(outputDir, "images");

  // Create directories
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(imagesDir, { recursive: true });

  // 1. Write thesis.json (canonical data source)
  writeFileSync(
    join(outputDir, "thesis.json"),
    JSON.stringify(data, null, 2) + "\n",
    "utf-8"
  );

  // 2. Write individual section markdown files
  const sectionFilenames: Map<string, string> = new Map();
  for (let i = 0; i < data.sections.length; i++) {
    const section = data.sections[i];
    const filename = sectionFilename(section, i);
    sectionFilenames.set(section.id, filename);

    const markdown = sectionToMarkdown(section);
    writeFileSync(join(outputDir, filename), markdown, "utf-8");
  }

  // 3. Write thesis-structure.md (table of contents)
  const tocLines: string[] = [];
  tocLines.push("# Thesis Structure");
  tocLines.push("");
  tocLines.push(`**Title:** ${data.metadata.title ?? "Untitled"}`);
  tocLines.push(`**Format:** ${data.metadata.format}`);
  tocLines.push(`**Sections:** ${data.metadata.totalSections}`);
  tocLines.push(`**Parsed:** ${data.metadata.parsedAt}`);
  tocLines.push("");
  tocLines.push("## Table of Contents");
  tocLines.push("");

  for (const section of data.sections) {
    const indent = "  ".repeat(Math.max(0, section.depth - 1));
    const filename = sectionFilenames.get(section.id) ?? "";
    tocLines.push(
      `${indent}- [${section.number} ${section.title}](./${filename}) (${section.wordCount} words)`
    );
  }
  tocLines.push("");

  writeFileSync(
    join(outputDir, "thesis-structure.md"),
    tocLines.join("\n"),
    "utf-8"
  );

  // 4. Write references.json
  writeFileSync(
    join(outputDir, "references.json"),
    JSON.stringify(data.references, null, 2) + "\n",
    "utf-8"
  );

  // 5. Write references.md
  const refsLines: string[] = [];
  refsLines.push("# References");
  refsLines.push("");
  for (const ref of data.references) {
    refsLines.push(`- ${ref}`);
  }
  refsLines.push("");

  writeFileSync(
    join(outputDir, "references.md"),
    refsLines.join("\n"),
    "utf-8"
  );
}
