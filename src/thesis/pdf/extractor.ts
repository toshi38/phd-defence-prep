import { getDocumentProxy } from 'unpdf';

/**
 * Represents a single text item extracted from a PDF with position and font metadata.
 */
export interface PdfTextItem {
  text: string;
  fontSize: number;
  x: number;
  y: number;
  fontName: string;
  page: number;
  width: number;
  isFootnote: boolean;
}

/**
 * Result of PDF text extraction.
 */
export interface PdfExtractionResult {
  items: PdfTextItem[];
  totalPages: number;
}

/**
 * Compute the most frequent value in an array of numbers (the mode).
 * Used to determine body font size from all text items.
 */
function computeMode(values: number[]): number {
  if (values.length === 0) return 12; // fallback default
  const freq = new Map<number, number>();
  for (const v of values) {
    // Round to 1 decimal to handle slight variations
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
 * Detect columns by clustering x-positions of text items on a page.
 * Returns sorted items: left column top-to-bottom, then right column top-to-bottom.
 * For single column layout, returns items sorted top-to-bottom.
 */
function sortByReadingOrder(items: PdfTextItem[], pageWidth: number): PdfTextItem[] {
  if (items.length === 0) return items;

  // Cluster x-positions to detect columns
  const xPositions = items.map((item) => item.x).sort((a, b) => a - b);

  // Find if there's a gap in x-positions suggesting two columns
  // Gap threshold: 30% of page width
  const gapThreshold = pageWidth * 0.3;
  const midPoint = pageWidth / 2;

  // Check for bimodal distribution of x-positions
  const leftItems = items.filter((item) => item.x < midPoint);
  const rightItems = items.filter((item) => item.x >= midPoint);

  // Two columns detected if both have significant items and there's a gap
  const hasLeftCluster = leftItems.length >= 3;
  const hasRightCluster = rightItems.length >= 3;

  if (hasLeftCluster && hasRightCluster) {
    // Find max x of left cluster and min x of right cluster
    const maxLeftX = Math.max(...leftItems.map((item) => item.x));
    const minRightX = Math.min(...rightItems.map((item) => item.x));
    const gap = minRightX - maxLeftX;

    if (gap > gapThreshold) {
      // Two-column layout: sort left column top-to-bottom, then right column top-to-bottom
      // PDF y-coordinate: larger y = higher on page
      leftItems.sort((a, b) => b.y - a.y);
      rightItems.sort((a, b) => b.y - a.y);
      return [...leftItems, ...rightItems];
    }
  }

  // Single column: sort by y descending (top of page first in PDF coordinates)
  return [...items].sort((a, b) => b.y - a.y);
}

/**
 * Extract text items from a PDF buffer with font metadata and position information.
 * Handles column detection (reading order), footnote tagging, and multi-page PDFs.
 *
 * Returns empty result for invalid/corrupt PDFs instead of throwing.
 */
export async function extractPdfText(buffer: Buffer): Promise<PdfExtractionResult> {
  if (buffer.length === 0) {
    return { items: [], totalPages: 0 };
  }

  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(buffer));
  } catch {
    return { items: [], totalPages: 0 };
  }

  const totalPages = pdf.numPages;
  const allItems: PdfTextItem[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    let page;
    try {
      page = await pdf.getPage(pageNum);
    } catch {
      continue;
    }

    const content = await page.getTextContent();
    const pageItems: PdfTextItem[] = [];

    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;

      const transform = (item as { transform: number[] }).transform;
      const fontSize = Math.max(Math.abs(transform[0]), Math.abs(transform[3]));
      const x = transform[4];
      const y = transform[5];
      const fontName = (item as { fontName: string }).fontName ?? '';
      const width = (item as { width: number }).width ?? 0;

      pageItems.push({
        text: item.str,
        fontSize,
        x,
        y,
        fontName,
        page: pageNum,
        width,
        isFootnote: false, // Set below
      });
    }

    // Detect footnotes on this page
    if (pageItems.length > 0) {
      // Get page height from viewport for footnote region detection
      const viewport = page.getViewport({ scale: 1.0 });
      const pageHeight = viewport.height;

      // Body font size = mode of font sizes on this page
      const fontSizes = pageItems.map((item) => item.fontSize);
      const bodyFontSize = computeMode(fontSizes);

      // Footnote detection: items in bottom 15% of page with smaller font
      const footnoteYThreshold = pageHeight * 0.15;
      for (const item of pageItems) {
        if (
          item.y < footnoteYThreshold &&
          item.fontSize < bodyFontSize * 0.85
        ) {
          item.isFootnote = true;
        }
      }
    }

    // Sort by reading order (handles columns)
    // Use standard US Letter width as default; could be enhanced with actual page width
    const viewport = page.getViewport({ scale: 1.0 });
    const sortedItems = sortByReadingOrder(pageItems, viewport.width);

    allItems.push(...sortedItems);
  }

  // Clean up the document proxy
  try {
    pdf.cleanup();
  } catch {
    // Ignore cleanup errors
  }

  return { items: allItems, totalPages };
}
