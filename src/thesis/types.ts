/**
 * Supported thesis formats in v1.
 * LaTeX and Word are deferred to v2.
 */
export type SupportedFormat = "pdf" | "markdown";

/**
 * Metadata about the parsed thesis.
 */
export interface ThesisMetadata {
  title: string | null;
  format: SupportedFormat;
  totalPages: number | null; // PDF only
  totalSections: number;
  parsedAt: string; // ISO 8601 timestamp
}

/**
 * A single section of the thesis.
 */
export interface Section {
  id: string; // e.g., "ch1-s2-1" or "sec-2.1"
  number: string; // Original thesis numbering, e.g., "2.1" or "Chapter 1"
  title: string; // Section heading text
  depth: number; // Heading depth: 1=chapter, 2=section, 3=subsection
  content: string; // Full text content of the section (markdown formatted)
  pageStart: number | null; // PDF only: first page of section
  pageEnd: number | null; // PDF only: last page of section
  wordCount: number; // Word count for the section content
  images: SectionImage[]; // Images found in this section
  footnotes: Footnote[]; // Footnotes referenced in this section
  parent: string | null; // Parent section ID, null for top-level
  children: string[]; // Child section IDs
}

/**
 * An image extracted from the thesis.
 */
export interface SectionImage {
  id: string; // e.g., "page5-img1"
  filename: string; // e.g., "page5-img1.png"
  path: string; // Relative path from .defence/thesis/, e.g., "images/page5-img1.png"
  page: number | null; // PDF page number, null for markdown
  caption: string | null; // Caption text if detected
}

/**
 * A footnote extracted from the thesis.
 */
export interface Footnote {
  number: number; // Footnote reference number
  text: string; // Footnote content
}

/**
 * Complete parsed thesis structure.
 * This is the canonical data -- written as thesis.json.
 */
export interface ThesisStructure {
  metadata: ThesisMetadata;
  sections: Section[];
  references: string[]; // Raw reference strings from bibliography section
}

/**
 * Parse result following project convention (discriminated union).
 */
export type ParseResult =
  | { success: true; data: ThesisStructure }
  | { success: false; error: string };
