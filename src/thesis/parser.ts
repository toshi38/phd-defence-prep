import { existsSync, readFileSync, writeFileSync } from "fs";
import { dirname, extname, resolve, join } from "path";
import { loadConfig } from "../config/loader.js";
import { DEFAULT_CONFIG_PATH, DEFENCE_DIR } from "../config/defaults.js";
import { parseMarkdownThesis } from "./markdown/extractor.js";
import { extractPdfText } from "./pdf/extractor.js";
import { detectHeadings, buildSectionHierarchy } from "./pdf/structure.js";
import { extractPdfImages } from "./pdf/images.js";
import { detectTables, tableToMarkdown } from "./pdf/tables.js";
import { chunkSections } from "./chunker.js";
import { writeThesisOutput } from "./writer.js";
import type {
  SupportedFormat,
  ParseResult,
  ThesisStructure,
  Section,
  Footnote,
} from "./types.js";

/**
 * Detect the thesis format from file extension or explicit config format.
 *
 * If configFormat is provided, it takes precedence over file extension.
 * Returns the detected SupportedFormat or an error object with a message.
 *
 * Unsupported formats return clear v2 guidance messages.
 */
export function detectFormat(
  filePath: string,
  configFormat?: string
): SupportedFormat | { error: string } {
  // If config format is explicitly set, prefer it
  if (configFormat) {
    if (configFormat === "pdf" || configFormat === "markdown") {
      return configFormat;
    }
    if (configFormat === "latex") {
      return {
        error:
          'Format "latex" is not supported in v1. LaTeX support coming in v2. For now, export your thesis to PDF or convert to markdown.',
      };
    }
    if (configFormat === "docx") {
      return {
        error:
          'Format "docx" is not supported in v1. Word support coming in v2. For now, export your thesis to PDF or convert to markdown.',
      };
    }
    return { error: `Unsupported format "${configFormat}"` };
  }

  // Auto-detect from file extension
  const ext = extname(filePath).toLowerCase();

  switch (ext) {
    case ".pdf":
      return "pdf";
    case ".md":
    case ".markdown":
      return "markdown";
    case ".tex":
      return {
        error:
          'Unsupported file extension ".tex". LaTeX support coming in v2. For now, export to PDF or convert to markdown.',
      };
    case ".docx":
      return {
        error:
          'Unsupported file extension ".docx". Word support coming in v2. For now, export to PDF or convert to markdown.',
      };
    default:
      return {
        error: `Unsupported file extension "${ext}". Supported formats: .pdf, .md. LaTeX/Word support coming in v2.`,
      };
  }
}

/**
 * Generate a section ID from a heading number and index.
 */
function generateSectionId(number: string, index: number): string {
  const chapterMatch = number.match(/^Chapter\s+(\d+)$/i);
  if (chapterMatch) {
    return `ch-${chapterMatch[1]}`;
  }
  if (number && /^\d/.test(number)) {
    return `sec-${number}`;
  }
  return `sec-${index + 1}`;
}

/**
 * Build Section[] from PDF text items, headings, images, and tables.
 */
function buildPdfSections(
  items: import("./pdf/extractor.js").PdfTextItem[],
  headings: import("./pdf/structure.js").HeadingCandidate[],
  images: import("./pdf/images.js").ExtractedImage[],
  tables: import("./pdf/tables.js").DetectedTable[]
): { sections: Section[]; references: string[] } {
  if (headings.length === 0) {
    // No headings found -- treat entire document as single section
    const allText = items
      .filter((item) => !item.isFootnote)
      .map((item) => item.text)
      .join(" ");

    return {
      sections: [
        {
          id: "sec-1",
          number: "1",
          title: "Document",
          depth: 1,
          content: allText,
          pageStart: items.length > 0 ? items[0].page : null,
          pageEnd: items.length > 0 ? items[items.length - 1].page : null,
          wordCount: allText.split(/\s+/).filter((w) => w.length > 0).length,
          images: [],
          footnotes: [],
          parent: null,
          children: [],
        },
      ],
      references: [],
    };
  }

  const REFERENCES_PATTERN = /^references|bibliography|works cited$/i;
  const sections: Section[] = [];
  let references: string[] = [];

  for (let h = 0; h < headings.length; h++) {
    const heading = headings[h];
    const nextHeading = h + 1 < headings.length ? headings[h + 1] : null;

    // Check if this is a references section
    const isReferences = REFERENCES_PATTERN.test(heading.title.trim());

    // Collect text items between this heading and the next
    const sectionItems = items.filter((item) => {
      // Item must come after this heading
      if (item.page < heading.page) return false;
      if (item.page === heading.page && item.y > heading.y) return false;

      // Item must come before next heading (if any)
      if (nextHeading) {
        if (item.page > nextHeading.page) return false;
        if (item.page === nextHeading.page && item.y <= nextHeading.y)
          return false;
      }

      return true;
    });

    // Separate body text and footnotes
    const bodyItems = sectionItems.filter(
      (item) =>
        !item.isFootnote &&
        item.text.trim() !== heading.text.trim()
    );
    const footnoteItems = sectionItems.filter((item) => item.isFootnote);

    // Reconstruct body text with paragraph detection
    let bodyText = "";
    let prevY: number | null = null;
    let prevPage: number | null = null;

    for (const item of bodyItems) {
      if (prevY !== null && prevPage !== null) {
        if (item.page !== prevPage) {
          bodyText += "\n\n";
        } else {
          const yGap = Math.abs(prevY - item.y);
          // Estimate line height from font size
          const lineHeight = item.fontSize * 1.2;
          if (yGap > lineHeight * 1.5) {
            bodyText += "\n\n"; // Paragraph break
          } else {
            bodyText += " ";
          }
        }
      }
      bodyText += item.text;
      prevY = item.y;
      prevPage = item.page;
    }

    // Insert tables at their positions within the section
    const sectionTables = tables.filter((table) => {
      const sectionPageStart = heading.page;
      const sectionPageEnd = nextHeading ? nextHeading.page : Infinity;
      return table.page >= sectionPageStart && table.page <= sectionPageEnd;
    });

    for (const table of sectionTables) {
      bodyText += "\n\n" + tableToMarkdown(table);
    }

    // Extract footnotes
    const footnotes: Footnote[] = [];
    let fnNum = 1;
    for (const item of footnoteItems) {
      // Try to extract footnote number from text
      const match = item.text.match(/^(\d+)\s*(.*)/);
      if (match) {
        footnotes.push({
          number: parseInt(match[1], 10),
          text: match[2],
        });
      } else {
        footnotes.push({ number: fnNum, text: item.text });
        fnNum++;
      }
    }

    // Attach images from the same page range
    const sectionImages = images
      .filter((img) => {
        if (img.page < heading.page) return false;
        if (nextHeading && img.page > nextHeading.page) return false;
        return true;
      })
      .map((img) => ({
        id: img.id,
        filename: img.filename,
        path: `images/${img.filename}`,
        page: img.page,
        caption: null as string | null,
      }));

    const wordCount = bodyText
      .split(/\s+/)
      .filter((w) => w.length > 0).length;

    if (isReferences) {
      // Extract references as paragraphs
      references = bodyText
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      continue;
    }

    const sectionNumber = heading.number || `${h + 1}`;
    const id = generateSectionId(sectionNumber, h);

    sections.push({
      id,
      number: sectionNumber,
      title: heading.title,
      depth: heading.depth,
      content: bodyText.trim(),
      pageStart: heading.page,
      pageEnd: nextHeading ? nextHeading.page : items.length > 0 ? items[items.length - 1].page : heading.page,
      wordCount,
      images: sectionImages,
      footnotes,
      parent: null,
      children: [],
    });
  }

  // Build parent/child hierarchy
  const ancestors: Map<number, Section> = new Map();
  for (const section of sections) {
    for (const [depth] of ancestors) {
      if (depth >= section.depth) {
        ancestors.delete(depth);
      }
    }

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

  return { sections, references };
}

/**
 * Parse a thesis file into a structured ThesisStructure.
 *
 * This is the main entry point for the thesis parsing pipeline.
 * Reads config, detects format, dispatches to the appropriate parser,
 * chunks sections, writes output to .defence/thesis/, and updates status.json.
 *
 * @param configPath - Path to defence-config.yaml (defaults to "defence-config.yaml")
 * @returns ParseResult discriminated union
 */
export async function parseThesis(
  configPath?: string
): Promise<ParseResult> {
  // 1. Load config
  const effectivePath = configPath ?? DEFAULT_CONFIG_PATH;
  const config = loadConfig(effectivePath);

  if (!config.success) {
    return { success: false, error: config.error };
  }

  // 2. Detect format
  const thesisPath = config.data.thesis.path;
  const format = detectFormat(thesisPath, config.data.thesis.format);

  if (typeof format !== "string") {
    return { success: false, error: format.error };
  }

  // 3. Check file exists
  if (!existsSync(thesisPath)) {
    return {
      success: false,
      error: `Thesis file not found: ${thesisPath}`,
    };
  }

  // Derive base path from config location
  const basePath = dirname(resolve(effectivePath));

  let structure: ThesisStructure;

  try {
    if (format === "markdown") {
      // 4a. Markdown path
      const content = readFileSync(thesisPath, "utf-8");
      const parseResult = parseMarkdownThesis(content, thesisPath);

      if (!parseResult.success) {
        return parseResult;
      }

      // Chunk sections
      const chunked = chunkSections(parseResult.data.sections);

      structure = {
        metadata: {
          ...parseResult.data.metadata,
          totalSections: chunked.length,
        },
        sections: chunked,
        references: parseResult.data.references,
      };
    } else {
      // 4b. PDF path
      const buffer = readFileSync(thesisPath);

      // Extract text
      const { items, totalPages } = await extractPdfText(buffer);

      if (items.length === 0) {
        return {
          success: false,
          error: `No text content found in PDF: ${thesisPath}`,
        };
      }

      // Detect headings and build hierarchy
      const headings = detectHeadings(items);
      const hierarchy = buildSectionHierarchy(headings);

      // Extract images
      const imagesDir = join(basePath, DEFENCE_DIR, "thesis", "images");
      const images = await extractPdfImages(buffer, imagesDir);

      // Detect tables
      const tables = detectTables(items);

      // Build sections from PDF data
      const { sections, references } = buildPdfSections(
        items,
        hierarchy,
        images,
        tables
      );

      // Chunk sections
      const chunked = chunkSections(sections);

      // Detect title from first heading or metadata
      const title =
        config.data.thesis.title ??
        (headings.length > 0 ? headings[0].title : null);

      structure = {
        metadata: {
          title,
          format: "pdf",
          totalPages,
          totalSections: chunked.length,
          parsedAt: new Date().toISOString(),
        },
        sections: chunked,
        references,
      };
    }

    // 5. Write output
    await writeThesisOutput(structure, basePath);

    // 6. Update status.json
    const statusPath = join(basePath, DEFENCE_DIR, "status.json");
    try {
      let status: Record<string, unknown> = {};
      if (existsSync(statusPath)) {
        status = JSON.parse(readFileSync(statusPath, "utf-8"));
      }
      status.thesis_parsed = true;
      status.last_updated = new Date().toISOString();
      writeFileSync(
        statusPath,
        JSON.stringify(status, null, 2) + "\n",
        "utf-8"
      );
    } catch {
      // Non-fatal: status update failure shouldn't break parsing
    }

    return { success: true, data: structure };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to parse thesis: ${message}`,
    };
  }
}
