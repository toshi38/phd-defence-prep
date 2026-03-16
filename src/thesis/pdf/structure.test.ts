import { describe, it, expect } from 'vitest';
import { detectHeadings, buildSectionHierarchy, type HeadingCandidate } from './structure.js';
import type { PdfTextItem } from './extractor.js';

/**
 * Helper to create a PdfTextItem for testing.
 */
function makeItem(overrides: Partial<PdfTextItem> & { text: string }): PdfTextItem {
  return {
    fontSize: 12,
    x: 72,
    y: 700,
    fontName: 'Helvetica',
    page: 1,
    width: 50,
    isFootnote: false,
    ...overrides,
  };
}

describe('detectHeadings', () => {
  it('identifies heading candidates by relative font size (> 1.15x body text)', () => {
    const items: PdfTextItem[] = [
      // Body text items (12pt) - majority to establish body font size
      makeItem({ text: 'Body text line one.', fontSize: 12, y: 700 }),
      makeItem({ text: 'Body text line two.', fontSize: 12, y: 680 }),
      makeItem({ text: 'Body text line three.', fontSize: 12, y: 660 }),
      makeItem({ text: 'Body text line four.', fontSize: 12, y: 640 }),
      makeItem({ text: 'Body text line five.', fontSize: 12, y: 620 }),
      // Heading (16pt = 1.33x body)
      makeItem({ text: 'Chapter 1: Introduction', fontSize: 16, y: 750, fontName: 'Helvetica-Bold' }),
    ];

    const headings = detectHeadings(items);
    expect(headings.length).toBeGreaterThanOrEqual(1);

    const chapterHeading = headings.find((h) => h.text.includes('Introduction'));
    expect(chapterHeading).toBeDefined();
    expect(chapterHeading!.number).toBe('1');
    expect(chapterHeading!.title).toBe('Introduction');
  });

  it('detects headings by bold font name combined with numbering pattern', () => {
    const items: PdfTextItem[] = [
      makeItem({ text: 'Body text.', fontSize: 12, y: 700 }),
      makeItem({ text: 'More body text.', fontSize: 12, y: 680 }),
      makeItem({ text: 'Even more body.', fontSize: 12, y: 660 }),
      makeItem({ text: 'Still body text.', fontSize: 12, y: 640 }),
      makeItem({ text: 'And more body.', fontSize: 12, y: 620 }),
      // Bold heading that matches numbering pattern but font size is only slightly bigger
      makeItem({
        text: '1.1 Background',
        fontSize: 14,
        y: 600,
        fontName: 'Helvetica-Bold',
      }),
    ];

    const headings = detectHeadings(items);
    const bgHeading = headings.find((h) => h.text.includes('Background'));
    expect(bgHeading).toBeDefined();
    expect(bgHeading!.number).toBe('1.1');
    expect(bgHeading!.title).toBe('Background');
  });

  it('assigns correct depth tiers based on font size (largest = depth 1)', () => {
    const items: PdfTextItem[] = [
      // Body text (12pt)
      makeItem({ text: 'Body.', fontSize: 12, y: 700 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 680 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 660 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 640 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 620 }),
      // Chapter heading - largest (18pt)
      makeItem({ text: 'Chapter 1: Introduction', fontSize: 18, y: 750, fontName: 'Helvetica-Bold', page: 1 }),
      // Section heading - medium (14pt)
      makeItem({ text: '1.1 Background', fontSize: 14, y: 500, fontName: 'Helvetica-Bold', page: 1 }),
      // Subsection heading - smaller (13pt)
      makeItem({ text: '1.1.1 History', fontSize: 13, y: 400, fontName: 'Helvetica-Bold', page: 1 }),
    ];

    const headings = detectHeadings(items);

    const chapterH = headings.find((h) => h.title === 'Introduction');
    const sectionH = headings.find((h) => h.title === 'Background');
    const subsectionH = headings.find((h) => h.title === 'History');

    expect(chapterH).toBeDefined();
    expect(sectionH).toBeDefined();
    expect(subsectionH).toBeDefined();

    expect(chapterH!.depth).toBe(1);
    expect(sectionH!.depth).toBe(2);
    expect(subsectionH!.depth).toBe(3);
  });

  it('extracts heading numbering patterns correctly', () => {
    const items: PdfTextItem[] = [
      makeItem({ text: 'Body.', fontSize: 12, y: 700 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 680 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 660 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 640 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 620 }),
      makeItem({ text: 'Chapter 1: Introduction', fontSize: 18, y: 750, fontName: 'Helvetica-Bold' }),
      makeItem({ text: '2.3.1 Survey Design', fontSize: 14, y: 500, fontName: 'Helvetica-Bold' }),
    ];

    const headings = detectHeadings(items);

    const ch1 = headings.find((h) => h.title === 'Introduction');
    expect(ch1).toBeDefined();
    expect(ch1!.number).toBe('1');

    const survey = headings.find((h) => h.title === 'Survey Design');
    expect(survey).toBeDefined();
    expect(survey!.number).toBe('2.3.1');
  });

  it('detects unnumbered headings by font size alone', () => {
    const items: PdfTextItem[] = [
      makeItem({ text: 'Body.', fontSize: 12, y: 700 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 680 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 660 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 640 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 620 }),
      // Unnumbered heading with large font
      makeItem({ text: 'Abstract', fontSize: 18, y: 750, fontName: 'Helvetica-Bold' }),
    ];

    const headings = detectHeadings(items);
    const abstractH = headings.find((h) => h.text.includes('Abstract'));
    expect(abstractH).toBeDefined();
    expect(abstractH!.number).toBe('');
    expect(abstractH!.title).toBe('Abstract');
  });

  it('returns headings sorted by page then y-position (document order)', () => {
    const items: PdfTextItem[] = [
      makeItem({ text: 'Body.', fontSize: 12, y: 700, page: 1 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 680, page: 1 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 660, page: 1 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 640, page: 1 }),
      makeItem({ text: 'Body.', fontSize: 12, y: 620, page: 1 }),
      // Headings out of order
      makeItem({ text: 'Chapter 2: Methods', fontSize: 18, y: 720, fontName: 'Helvetica-Bold', page: 2 }),
      makeItem({ text: 'Chapter 1: Introduction', fontSize: 18, y: 750, fontName: 'Helvetica-Bold', page: 1 }),
    ];

    const headings = detectHeadings(items);
    expect(headings[0].text).toContain('Introduction');
    expect(headings[1].text).toContain('Methods');
  });
});

describe('buildSectionHierarchy', () => {
  it('produces a validated tree from heading candidates with correct depth relationships', () => {
    const headings: HeadingCandidate[] = [
      { text: 'Chapter 1: Introduction', fontSize: 18, fontName: 'Helvetica-Bold', page: 1, y: 750, depth: 1, number: '1', title: 'Introduction' },
      { text: '1.1 Background', fontSize: 14, fontName: 'Helvetica-Bold', page: 1, y: 500, depth: 2, number: '1.1', title: 'Background' },
      { text: '1.2 Motivation', fontSize: 14, fontName: 'Helvetica-Bold', page: 2, y: 700, depth: 2, number: '1.2', title: 'Motivation' },
      { text: 'Chapter 2: Methods', fontSize: 18, fontName: 'Helvetica-Bold', page: 3, y: 750, depth: 1, number: '2', title: 'Methods' },
    ];

    const result = buildSectionHierarchy(headings);

    // Should return headings in document order
    expect(result).toHaveLength(4);
    expect(result[0].title).toBe('Introduction');
    expect(result[1].title).toBe('Background');
    expect(result[2].title).toBe('Motivation');
    expect(result[3].title).toBe('Methods');

    // Depths should be preserved/validated
    expect(result[0].depth).toBe(1);
    expect(result[1].depth).toBe(2);
    expect(result[2].depth).toBe(2);
    expect(result[3].depth).toBe(1);
  });

  it('handles empty heading list', () => {
    const result = buildSectionHierarchy([]);
    expect(result).toEqual([]);
  });

  it('handles single heading', () => {
    const headings: HeadingCandidate[] = [
      { text: 'Chapter 1: Intro', fontSize: 18, fontName: 'Helvetica-Bold', page: 1, y: 750, depth: 1, number: '1', title: 'Intro' },
    ];

    const result = buildSectionHierarchy(headings);
    expect(result).toHaveLength(1);
    expect(result[0].depth).toBe(1);
  });

  it('normalizes inconsistent depth jumps (e.g., depth 1 to depth 3)', () => {
    const headings: HeadingCandidate[] = [
      { text: 'Chapter 1: Intro', fontSize: 18, fontName: 'Helvetica-Bold', page: 1, y: 750, depth: 1, number: '1', title: 'Intro' },
      // Depth jumps from 1 to 3 (skipping 2) - should be normalized
      { text: '1.1.1 Detail', fontSize: 13, fontName: 'Helvetica-Bold', page: 1, y: 500, depth: 3, number: '1.1.1', title: 'Detail' },
    ];

    const result = buildSectionHierarchy(headings);
    expect(result).toHaveLength(2);
    // The depth-3 should be normalized to depth-2 since there's no depth-2 parent
    expect(result[1].depth).toBe(2);
  });
});
