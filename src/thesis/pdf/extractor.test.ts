import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { extractPdfText, type PdfTextItem } from './extractor.js';

const samplePdfPath = join(__dirname, '../../../test/fixtures/sample.pdf');

describe('extractPdfText', () => {
  it('returns array of PdfTextItem objects with required properties', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    expect(result.items.length).toBeGreaterThan(0);
    expect(result.totalPages).toBeGreaterThan(0);

    const item = result.items[0];
    expect(item).toHaveProperty('text');
    expect(item).toHaveProperty('fontSize');
    expect(item).toHaveProperty('x');
    expect(item).toHaveProperty('y');
    expect(item).toHaveProperty('fontName');
    expect(item).toHaveProperty('page');
    expect(item).toHaveProperty('isFootnote');
    expect(typeof item.text).toBe('string');
    expect(typeof item.fontSize).toBe('number');
    expect(typeof item.x).toBe('number');
    expect(typeof item.y).toBe('number');
    expect(typeof item.fontName).toBe('string');
    expect(typeof item.page).toBe('number');
    expect(typeof item.isFootnote).toBe('boolean');
  });

  it('handles multi-page PDFs (totalPages matches actual page count)', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    // Our sample PDF has 3 pages
    expect(result.totalPages).toBe(3);

    // Items should span pages 1-3
    const pages = new Set(result.items.map((item) => item.page));
    expect(pages.has(1)).toBe(true);
    expect(pages.has(2)).toBe(true);
    expect(pages.has(3)).toBe(true);
  });

  it('extracts text including chapter headings from page 1', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    const page1Items = result.items.filter((item) => item.page === 1);
    const page1Text = page1Items.map((item) => item.text).join(' ');

    // Should contain chapter heading text
    expect(page1Text).toContain('Chapter 1');
    expect(page1Text).toContain('Introduction');
  });

  it('tags footnote items with isFootnote=true based on position and font size', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    // Page 2 has a footnote at the bottom in 9pt font
    const page2Items = result.items.filter((item) => item.page === 2);
    const footnoteItems = page2Items.filter((item) => item.isFootnote);

    expect(footnoteItems.length).toBeGreaterThan(0);

    // Footnote text should contain the Smith et al. reference
    const footnoteText = footnoteItems.map((item) => item.text).join(' ');
    expect(footnoteText).toContain('Smith');
  });

  it('sorts column text in correct reading order (single-column per page)', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    // For single-column layout, items on the same page should be in
    // top-to-bottom order (descending y in PDF coordinates, but sorted
    // so the topmost item comes first)
    const page1Items = result.items.filter(
      (item) => item.page === 1 && !item.isFootnote,
    );

    // The first item on page 1 should be the title (highest y, largest font)
    expect(page1Items[0].text).toContain('Sample Thesis');
  });

  it('returns error result for empty/corrupt buffer', async () => {
    const emptyBuffer = Buffer.alloc(0);
    const result = await extractPdfText(emptyBuffer);

    expect(result.items).toEqual([]);
    expect(result.totalPages).toBe(0);
  });

  it('detects different font sizes for headings vs body text', async () => {
    const buffer = readFileSync(samplePdfPath);
    const result = await extractPdfText(buffer);

    const page1Items = result.items.filter((item) => item.page === 1);

    // Title should have a larger font size than body text
    const titleItem = page1Items.find((item) => item.text.includes('Sample Thesis'));
    const bodyItem = page1Items.find(
      (item) => item.text.includes('comprehensive') || item.text.includes('techniques'),
    );

    expect(titleItem).toBeDefined();
    expect(bodyItem).toBeDefined();
    if (titleItem && bodyItem) {
      expect(titleItem.fontSize).toBeGreaterThan(bodyItem.fontSize);
    }
  });
});
