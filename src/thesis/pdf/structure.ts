import type { PdfTextItem } from './extractor.js';

/**
 * Represents a detected heading in a PDF document.
 */
export interface HeadingCandidate {
  text: string;
  fontSize: number;
  fontName: string;
  page: number;
  y: number;
  depth: number;     // 1=chapter, 2=section, 3=subsection
  number: string;    // Extracted numbering: "1", "1.1", "2.3.1", or "" for unnumbered
  title: string;     // Text after numbering: "Introduction", "Background"
}

/**
 * Heading numbering regex: matches "Chapter N", "N.N.N", or plain numbered headings.
 * Groups: (1) = number portion, (2) = title after number
 */
const HEADING_NUMBER_RE = /^(?:Chapter\s+)?(\d+(?:\.\d+)*)[.:)]*\s*(.*)/i;

/**
 * Compute the most frequent value in an array of numbers (the mode).
 */
function computeMode(values: number[]): number {
  if (values.length === 0) return 12;
  const freq = new Map<number, number>();
  for (const v of values) {
    const rounded = Math.round(v * 10) / 10;
    freq.set(rounded, (freq.get(rounded) ?? 0) + 1);
  }
  let maxCount = 0;
  let mode = values[0];
  for (const [val, count] of freq) {
    if (count > maxCount) {
      maxCount = count;
      mode = val;
    }
  }
  return mode;
}

/**
 * Cluster heading font sizes into depth tiers using simple binning.
 * Largest font sizes get depth 1 (chapters), next tier gets depth 2, etc.
 * Returns a map from rounded fontSize to depth.
 */
function assignDepthTiers(headingSizes: number[]): Map<number, number> {
  if (headingSizes.length === 0) return new Map();

  // Get unique font sizes, sorted descending
  const uniqueSizes = [...new Set(headingSizes.map((s) => Math.round(s * 10) / 10))].sort(
    (a, b) => b - a,
  );

  // Cluster sizes that are within 0.5pt of each other
  // Using a tight threshold so that e.g. 14pt sections and 13pt subsections
  // are recognized as distinct depth tiers.
  const clusters: number[][] = [];
  let currentCluster: number[] = [uniqueSizes[0]];

  for (let i = 1; i < uniqueSizes.length; i++) {
    const prev = currentCluster[currentCluster.length - 1];
    if (prev - uniqueSizes[i] <= 0.5) {
      currentCluster.push(uniqueSizes[i]);
    } else {
      clusters.push(currentCluster);
      currentCluster = [uniqueSizes[i]];
    }
  }
  clusters.push(currentCluster);

  // Map each font size to a depth (1-based, max 4)
  const depthMap = new Map<number, number>();
  for (let i = 0; i < Math.min(clusters.length, 4); i++) {
    for (const size of clusters[i]) {
      depthMap.set(size, i + 1);
    }
  }

  return depthMap;
}

/**
 * Detect heading candidates from PDF text items using font-size heuristics
 * and text patterns.
 *
 * Algorithm:
 * 1. Compute body font size (most frequent font size across all items)
 * 2. Identify candidates: fontSize > bodyFontSize * 1.15 OR bold + numbered
 * 3. Extract numbering from heading text
 * 4. Assign depth tiers from font size clustering
 * 5. Sort in document order (page, then y descending for top-first)
 */
export function detectHeadings(items: PdfTextItem[]): HeadingCandidate[] {
  if (items.length === 0) return [];

  // Filter out footnote items for body font size calculation
  const nonFootnoteItems = items.filter((item) => !item.isFootnote);
  const fontSizes = nonFootnoteItems.map((item) => item.fontSize);
  const bodyFontSize = computeMode(fontSizes);

  const fontSizeThreshold = bodyFontSize * 1.15;

  // Identify heading candidates
  const candidates: HeadingCandidate[] = [];
  const candidateFontSizes: number[] = [];

  for (const item of nonFootnoteItems) {
    const isBold = /bold|bd/i.test(item.fontName);
    const matchesNumbering = HEADING_NUMBER_RE.test(item.text.trim());
    const isLargeFont = item.fontSize > fontSizeThreshold;

    // Candidate if: large font OR (bold + numbering pattern)
    if (isLargeFont || (isBold && matchesNumbering)) {
      const text = item.text.trim();
      const match = HEADING_NUMBER_RE.exec(text);

      let number = '';
      let title = text;

      if (match) {
        number = match[1];
        title = match[2] || text;
      }

      // Clean title: remove leading/trailing colons, whitespace
      title = title.replace(/^[:\s]+|[:\s]+$/g, '').trim();
      if (!title && number) {
        title = text; // fallback to full text if title extraction failed
      }

      candidateFontSizes.push(Math.round(item.fontSize * 10) / 10);
      candidates.push({
        text,
        fontSize: item.fontSize,
        fontName: item.fontName,
        page: item.page,
        y: item.y,
        depth: 0, // assigned below
        number,
        title,
      });
    }
  }

  // Assign depth tiers based on font size clustering
  const depthMap = assignDepthTiers(candidateFontSizes);
  for (const candidate of candidates) {
    const rounded = Math.round(candidate.fontSize * 10) / 10;
    candidate.depth = depthMap.get(rounded) ?? 1;
  }

  // Sort in document order: by page ascending, then y descending (top of page first)
  candidates.sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    return b.y - a.y; // higher y = higher on page = earlier in document
  });

  return candidates;
}

/**
 * Build a section hierarchy from heading candidates.
 * Validates and normalizes depth assignments, ensuring no depth jumps > 1 level.
 * Returns headings in document order with validated depths.
 */
export function buildSectionHierarchy(headings: HeadingCandidate[]): HeadingCandidate[] {
  if (headings.length === 0) return [];

  // Make a copy to avoid mutating input
  const result = headings.map((h) => ({ ...h }));

  // Sort by document order (should already be sorted, but ensure)
  result.sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    return b.y - a.y;
  });

  // Normalize depths to prevent jumps greater than 1 level
  let prevDepth = 0;

  for (const heading of result) {
    if (heading.depth > prevDepth + 1) {
      // Depth jump too large, normalize to prevDepth + 1
      heading.depth = prevDepth + 1;
    }
    prevDepth = heading.depth;
  }

  return result;
}
