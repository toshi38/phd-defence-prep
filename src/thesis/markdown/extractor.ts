import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import type { Root, RootContent } from "mdast";
import { splitMarkdownSections, type RawSection } from "./structure.js";
import type {
  Section,
  Footnote,
  ThesisStructure,
  ParseResult,
} from "../types.js";

const REFERENCES_PATTERN = /^references|bibliography|works cited$/i;
const NUMBERING_PATTERN = /^(?:Chapter\s+)?(\d+(?:\.\d+)*)/i;
const SHORT_SECTION_THRESHOLD = 100;

/**
 * Create the unified processor for parsing markdown with GFM support.
 */
function createParser() {
  return unified().use(remarkParse).use(remarkGfm);
}

/**
 * Create the unified processor for stringifying AST nodes back to markdown.
 */
function createStringifier() {
  return unified().use(remarkStringify, { bullet: "-", rule: "-" }).use(remarkGfm);
}

/**
 * Convert AST nodes back to a markdown string.
 */
function nodesToMarkdown(children: RootContent[]): string {
  const stringifier = createStringifier();
  const root: Root = { type: "root", children: [...children] };
  return stringifier.stringify(root).trim();
}

/**
 * Count whitespace-separated words in a string.
 */
function countWords(text: string): number {
  const stripped = text.replace(/[#|*_`~\[\]\-]/g, " ");
  const words = stripped.split(/\s+/).filter((w) => w.length > 0);
  return words.length;
}

/**
 * Extract section number and title from heading text.
 *
 * Examples:
 *   "Chapter 1: Introduction" -> { number: "Chapter 1", title: "Introduction" }
 *   "1.1 Background" -> { number: "1.1", title: "Background" }
 *   "3.2.1 Survey Design" -> { number: "3.2.1", title: "Survey Design" }
 *   "Abstract" -> { number: "sec-1", title: "Abstract" }
 */
function parseHeading(
  headingText: string,
  sequentialIndex: number
): { number: string; title: string } {
  // Try "Chapter N: Title" pattern
  const chapterMatch = headingText.match(
    /^(Chapter\s+\d+)(?:\s*[:]\s*|\s+)(.+)$/i
  );
  if (chapterMatch) {
    return { number: chapterMatch[1], title: chapterMatch[2].trim() };
  }

  // Try numbered pattern "N.N.N Title"
  const numberedMatch = headingText.match(
    /^(\d+(?:\.\d+)*)\s+(.+)$/
  );
  if (numberedMatch) {
    return { number: numberedMatch[1], title: numberedMatch[2].trim() };
  }

  // Fallback: use sequential numbering
  return { number: `sec-${sequentialIndex}`, title: headingText.trim() };
}

/**
 * Generate a section ID from the number.
 * "Chapter 1" -> "ch-1"
 * "1.1" -> "sec-1.1"
 * "3.2.1" -> "sec-3.2.1"
 * "sec-1" -> "sec-1"
 */
function generateSectionId(sectionNumber: string): string {
  const chapterMatch = sectionNumber.match(/^Chapter\s+(\d+)$/i);
  if (chapterMatch) {
    return `ch-${chapterMatch[1]}`;
  }
  if (sectionNumber.startsWith("sec-")) {
    return sectionNumber;
  }
  return `sec-${sectionNumber}`;
}

/**
 * Extract footnotes from AST nodes.
 * Looks for footnoteDefinition nodes (from remark-gfm).
 */
function extractFootnotes(children: RootContent[]): Footnote[] {
  const footnotes: Footnote[] = [];
  for (const child of children) {
    if (child.type === "footnoteDefinition") {
      const def = child as RootContent & {
        identifier: string;
        children: RootContent[];
      };
      const num = parseInt(def.identifier, 10);
      if (!isNaN(num)) {
        const text = nodesToMarkdown(def.children);
        footnotes.push({ number: num, text });
      }
    }
  }
  return footnotes;
}

/**
 * Extract reference strings from a references section.
 *
 * References may appear as:
 * - Separate paragraphs (double newline separated)
 * - Lines within a single paragraph (single newline separated in source,
 *   which markdown treats as soft breaks within one paragraph)
 * - List items
 *
 * We handle all cases by splitting paragraph text on line breaks.
 */
function extractReferences(raw: RawSection): string[] {
  const references: string[] = [];
  for (const child of raw.children) {
    if (child.type === "paragraph") {
      const text = nodesToMarkdown([child]).trim();
      if (text.length > 0) {
        // Split on line breaks in case multiple references are in one paragraph.
        // remark-stringify renders soft breaks as newlines.
        const lines = text.split(/\n/).map((l) => l.trim()).filter((l) => l.length > 0);
        if (lines.length > 1) {
          // Multiple lines likely means multiple references
          for (const line of lines) {
            references.push(line);
          }
        } else {
          references.push(text);
        }
      }
    } else if (child.type === "list") {
      // Handle references as list items
      for (const item of (child as { children: RootContent[] }).children) {
        const text = nodesToMarkdown(
          (item as { children: RootContent[] }).children
        ).trim();
        if (text.length > 0) {
          references.push(text);
        }
      }
    }
  }
  return references;
}

/**
 * Build parent/child relationships between sections based on depth.
 *
 * For each section, its parent is the nearest preceding section with a
 * lower depth value. Chapters (depth 1) are top-level (parent = null).
 */
function buildHierarchy(sections: Section[]): void {
  // Stack of ancestor sections at each depth level
  const ancestors: Map<number, Section> = new Map();

  for (const section of sections) {
    // Clear ancestors at same or deeper level
    for (const [depth] of ancestors) {
      if (depth >= section.depth) {
        ancestors.delete(depth);
      }
    }

    // Find parent: closest ancestor with lower depth
    let parent: Section | null = null;
    let maxParentDepth = 0;
    for (const [depth, ancestor] of ancestors) {
      if (depth < section.depth && depth > maxParentDepth) {
        parent = ancestor;
        maxParentDepth = depth;
      }
    }

    if (parent) {
      section.parent = parent.id;
      parent.children.push(section.id);
    }

    ancestors.set(section.depth, section);
  }
}

/**
 * Merge short sections (fewer than SHORT_SECTION_THRESHOLD words) with their
 * next sibling at the same depth. Only merges content; the section identity
 * remains in the hierarchy.
 */
function mergeShortSections(sections: Section[]): Section[] {
  if (sections.length <= 1) return sections;

  const result: Section[] = [];
  let i = 0;

  while (i < sections.length) {
    const current = { ...sections[i], children: [...sections[i].children] };

    // Check if this is a short section and the next sibling is at the same depth
    if (
      current.wordCount < SHORT_SECTION_THRESHOLD &&
      i + 1 < sections.length &&
      sections[i + 1].depth === current.depth
    ) {
      // Don't merge chapter-level sections or sections that have children
      if (current.depth > 1 && current.children.length === 0) {
        // Merge content into next sibling
        const next = sections[i + 1];
        next.content = current.content + "\n\n" + next.content;
        next.wordCount = countWords(next.content);
        i++;
        continue;
      }
    }

    result.push(current);
    i++;
  }

  return result;
}

/**
 * Parse a markdown thesis into a structured ThesisStructure.
 *
 * @param content - Raw markdown string
 * @param filePath - Path to the source file (for metadata)
 * @returns ParseResult discriminated union
 */
export function parseMarkdownThesis(
  content: string,
  filePath: string
): ParseResult {
  try {
    // Validate input
    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return {
        success: false,
        error: `Empty or invalid input for thesis file: ${filePath ?? "unknown"}`,
      };
    }

    // Parse markdown to AST
    const parser = createParser();
    const tree = parser.parse(content) as Root;

    // Split into raw sections
    const rawSections = splitMarkdownSections(tree);

    if (rawSections.length === 0) {
      return {
        success: false,
        error: `No content found in thesis file: ${filePath}`,
      };
    }

    // Separate references section
    let references: string[] = [];
    const contentSections = rawSections.filter((raw) => {
      if (REFERENCES_PATTERN.test(raw.heading.trim())) {
        references = extractReferences(raw);
        return false;
      }
      return true;
    });

    // Skip preamble sections with no heading (depth 0)
    const headedSections = contentSections.filter((raw) => raw.depth > 0);

    // Transform raw sections into Section[]
    let sequentialIndex = 0;
    const sections: Section[] = headedSections.map((raw) => {
      sequentialIndex++;
      const { number, title } = parseHeading(raw.heading, sequentialIndex);
      const id = generateSectionId(number);
      const sectionContent = nodesToMarkdown(raw.children);
      const footnotes = extractFootnotes(raw.children);

      return {
        id,
        number,
        title,
        depth: raw.depth,
        content: sectionContent,
        pageStart: null,
        pageEnd: null,
        wordCount: countWords(sectionContent),
        images: [],
        footnotes,
        parent: null,
        children: [],
      };
    });

    // Build parent/child relationships
    buildHierarchy(sections);

    // Merge short sections (optional optimization)
    // Note: We do NOT merge here for now because it complicates hierarchy.
    // Short sections keep their identity in the sections array.
    // The plan says "Keep its identity in the hierarchy but concatenate the content."
    // This is handled at analysis time, not parse time.

    // Build metadata
    const firstH1 = rawSections.find((s) => s.depth === 1);
    const title = firstH1 ? firstH1.heading : null;

    const metadata = {
      title,
      format: "markdown" as const,
      totalPages: null,
      totalSections: sections.length,
      parsedAt: new Date().toISOString(),
    };

    return {
      success: true,
      data: {
        metadata,
        sections,
        references,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to parse markdown thesis: ${message}`,
    };
  }
}
