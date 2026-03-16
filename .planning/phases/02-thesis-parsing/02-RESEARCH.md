# Phase 2: Thesis Parsing - Research

**Researched:** 2026-03-16
**Domain:** PDF text extraction, markdown parsing, academic document structure detection
**Confidence:** HIGH

## Summary

This phase requires parsing two input formats (PDF and markdown) into a unified section-level output structure stored in `.defence/thesis/`. The core technical challenge is PDF parsing: extracting readable text from academic PDFs that use columns, footnotes, figure captions, and table captions, while also detecting chapter/section hierarchy and extracting embedded images. Markdown parsing is comparatively straightforward using the mature unified/remark ecosystem.

The recommended approach is **unpdf** for PDF text and image extraction (modern TypeScript-first library wrapping Mozilla pdf.js v5.4), combined with **remark-parse** from the unified ecosystem for markdown. For PDF section detection, the low-level `getDocumentProxy` API from unpdf provides access to per-item font size and position metadata, enabling heuristic heading detection based on font size changes relative to body text. Image extraction uses unpdf's `extractImages()` with **sharp** for converting raw pixel data to PNG files.

**Primary recommendation:** Use unpdf for all PDF operations (text, structure, images) via its high-level API where possible and low-level pdf.js proxy for heading detection. Use unified + remark-parse for markdown. Output dual format: JSON for agents, markdown files per section for humans.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Dual output: JSON as structured data + individual markdown files per section for human review
- A separate TOC/structure map file (e.g., `thesis-structure.md`) showing the full hierarchy at a glance
- Both formats live in `.defence/thesis/`
- Section-level chunking by default (each numbered section like 2.1, 2.2 becomes a chunk)
- Very long sections with sub-sections (e.g., 3.2.1, 3.2.2) are split at sub-section boundaries
- Preserve original thesis section numbering
- Figures: Extract images from PDFs into `.defence/thesis/images/` and link them in the section markdown files so multimodal agents can review them
- Tables: Convert table data to markdown tables where possible, inline in the section where they appear
- Footnotes: Inline at the bottom of the section where they're referenced, preserving context
- References/bibliography: Extract into a dedicated separate file (e.g., `references.md` or `references.json`) for the literature gap agent in Phase 4
- Auto-detect format from file extension when `thesis.format` is not set in config
- Fail with a clear error if extension is unrecognized or unsupported in v1
- Unsupported formats (LaTeX, Word): clear error message with guidance

### Claude's Discretion
- Section file naming convention (numbered with title slugs vs numbered only)
- Whether JSON or markdown files are the canonical source for agents
- PDF parsing library/tool choice
- Exact structure of thesis.json schema
- How to handle sections that are too short to be useful chunks
- Image extraction implementation details and fallback behavior

### Deferred Ideas (OUT OF SCOPE)
- Word (.docx) parsing -- v2 feature (FMT-02)
- LaTeX (.tex) parsing -- v2 feature (FMT-01)
- Holistic cross-section analysis agent -- Phase 4 concern
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| THES-01 | System can parse PDF thesis files and extract text content | unpdf `extractText()` with page-level text extraction; `getDocumentProxy` for lower-level access to text items with position/font metadata |
| THES-02 | System can parse markdown thesis files | unified + remark-parse to produce mdast; traverse headings with unist-util-visit to split into sections |
| THES-03 | System extracts chapter/section structure from parsed thesis | PDF: font-size heuristic from pdf.js transform matrix to detect headings; Markdown: heading nodes (depth 1-6) in mdast directly encode structure |
| THES-04 | System handles academic PDF features (columns, footnotes, figure captions, table captions) | unpdf `getDocumentProxy` provides per-item x/y coordinates for column detection; footnotes detectable by position (bottom of page) and font size; tables via coordinate clustering; images via `extractImages()` |
| THES-05 | System chunks thesis into section-level segments to avoid context window degradation | Section boundaries from heading detection (THES-03) define chunk boundaries; sub-sections split when parent exceeds threshold; output as individual files in `.defence/thesis/` |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| unpdf | ^0.12+ | PDF text extraction, image extraction, metadata | Modern TypeScript-first, zero deps, wraps pdf.js v5.4, UnJS ecosystem, ESM native |
| unified | ^11 | Content processing pipeline | Industry standard for structured text processing, fully typed |
| remark-parse | ^11 | Markdown to mdast AST | Standard markdown parser in unified ecosystem, full TypeScript support |
| remark-stringify | ^11 | mdast AST back to markdown | For writing section markdown files from AST nodes |
| sharp | ^0.33 | Image processing (raw pixels to PNG) | 30M+ weekly downloads, handles raw pixel data from unpdf extractImages |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| unist-util-visit | ^5 | AST tree traversal | Walking mdast to find heading nodes and extract sections |
| remark-gfm | ^4 | GitHub Flavored Markdown tables/footnotes | When input markdown uses GFM table syntax or footnotes |
| @types/mdast | ^4 | TypeScript types for mdast nodes | Type safety when working with markdown AST |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| unpdf | pdf-parse | pdf-parse is simpler but no image extraction, no position metadata for heading detection, needs @types package. unpdf provides everything needed in one package. |
| unpdf | pdfjs-dist directly | More control but heavier, more boilerplate, no convenience wrappers. unpdf wraps pdfjs-dist with better DX. |
| unpdf | pdf.js-extract | Good position data but last release v0.2.1 (Nov 2022), less maintained, no image extraction |
| remark-parse | marked / markdown-it | marked/markdown-it produce HTML, not ASTs. We need AST for section splitting. unified ecosystem is the standard for AST manipulation. |

**Installation:**
```bash
npm install unpdf unified remark-parse remark-stringify remark-gfm sharp unist-util-visit
npm install -D @types/mdast
```

**Note on image extraction:** unpdf's `extractImages()` returns raw pixel data (`Uint8ClampedArray` with width, height, channels). Use `sharp` to convert to PNG. The `@napi-rs/canvas` peer dependency is only needed for `renderPageAsImage()` (page-to-image rendering), NOT for `extractImages()` (embedded image extraction). This distinction matters -- we need embedded image extraction, not page rendering.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── config/              # [existing] Schema, loader, defaults
├── thesis/
│   ├── parser.ts        # Main entry: format detection, dispatch to PDF or MD parser
│   ├── pdf/
│   │   ├── extractor.ts # PDF text extraction with unpdf
│   │   ├── structure.ts # Heading detection from font-size heuristics
│   │   ├── images.ts    # Image extraction and PNG conversion
│   │   └── tables.ts    # Table detection from coordinate clustering
│   ├── markdown/
│   │   ├── extractor.ts # Markdown parsing with remark-parse
│   │   └── structure.ts # Section splitting from heading nodes
│   ├── chunker.ts       # Section-level chunking (shared logic)
│   ├── writer.ts        # Writes JSON + markdown files to .defence/thesis/
│   ├── types.ts         # Shared types: ThesisStructure, Section, Chunk, etc.
│   └── index.ts         # Public API exports
└── ...
```

### Pattern 1: Format Detection and Dispatch
**What:** Auto-detect thesis format from file extension, dispatch to appropriate parser
**When to use:** Entry point for all thesis parsing operations

```typescript
// src/thesis/parser.ts
import { loadConfig } from '../config/loader.js';
import { extname } from 'path';

type SupportedFormat = 'pdf' | 'markdown';

function detectFormat(filePath: string, configFormat?: string): SupportedFormat | { error: string } {
  if (configFormat) {
    if (configFormat === 'pdf' || configFormat === 'markdown') return configFormat;
    return { error: `Format "${configFormat}" is not supported in v1. LaTeX/Word support coming in v2. For now, export to PDF or convert to markdown.` };
  }

  const ext = extname(filePath).toLowerCase();
  const formatMap: Record<string, SupportedFormat> = {
    '.pdf': 'pdf',
    '.md': 'markdown',
    '.markdown': 'markdown',
  };

  const format = formatMap[ext];
  if (!format) {
    return { error: `Unsupported file extension "${ext}". Supported formats: .pdf, .md. LaTeX/Word support coming in v2.` };
  }
  return format;
}
```

### Pattern 2: PDF Heading Detection via Font-Size Heuristics
**What:** Detect section headings by analyzing font size distribution across the document
**When to use:** Structuring extracted PDF text into chapters/sections

```typescript
// Approach: Use unpdf's getDocumentProxy for low-level access
// Each text item from getTextContent() has a transform array:
//   transform[0] = horizontal scale (font size)
//   transform[4] = x position
//   transform[5] = y position
//
// Algorithm:
// 1. Extract all text items with font sizes across entire document
// 2. Compute body text size = most frequent font size
// 3. Items with font size > body size are heading candidates
// 4. Group heading candidates by font size tiers (Chapter > Section > Subsection)
// 5. Match against common patterns: "Chapter N", "N.N", "N.N.N", numbered sections
// 6. Build hierarchy tree from detected headings

interface TextItem {
  text: string;
  fontSize: number;
  x: number;
  y: number;
  fontName: string;
  page: number;
}

// Font size from pdf.js transform: Math.abs(transform[0]) or Math.abs(transform[3])
// whichever is larger (handles rotated text)
function getFontSize(transform: number[]): number {
  return Math.max(Math.abs(transform[0]), Math.abs(transform[3]));
}
```

### Pattern 3: Markdown Section Splitting with mdast
**What:** Parse markdown to AST, split at heading boundaries into sections
**When to use:** Processing markdown thesis files

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { visit } from 'unist-util-visit';
import type { Root, Heading } from 'mdast';

// Parse markdown into AST
const tree = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .parse(markdownContent) as Root;

// Find all headings to determine section boundaries
const headings: Array<{ node: Heading; index: number; depth: number; text: string }> = [];
visit(tree, 'heading', (node, index) => {
  if (index !== undefined) {
    const text = node.children
      .filter((c): c is { value: string } => 'value' in c)
      .map(c => c.value)
      .join('');
    headings.push({ node, index, depth: node.depth, text });
  }
});

// Split tree children at heading boundaries
// Each section = heading node + all siblings until next heading of same or higher level
```

### Pattern 4: Discriminated Union Results (Project Convention)
**What:** Follow the established loadConfig() pattern for error handling
**When to use:** All public-facing thesis parser functions

```typescript
type ParseResult =
  | { success: true; data: ThesisStructure }
  | { success: false; error: string };

export async function parseThesis(configPath: string): Promise<ParseResult> {
  const config = loadConfig(configPath);
  if (!config.success) return { success: false, error: config.error };
  // ... parse thesis ...
}
```

### Anti-Patterns to Avoid
- **Throwing exceptions for expected failures:** Use discriminated unions like the rest of the codebase, not try/catch for flow control
- **Reading entire PDF into memory multiple times:** Use `getDocumentProxy` once, pass the proxy to text extraction, image extraction, and structure detection
- **Hardcoding heading detection rules:** Different thesis templates use different heading styles. Build configurable heuristics, not rigid rules
- **Merging all pages into one string:** Keep page boundaries intact during structure detection; merge only for final output
- **Coupling PDF and markdown parsers:** They should share output types but have completely independent parsing logic

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| PDF text extraction | Custom PDF binary parser | unpdf `extractText()` | PDF format is extraordinarily complex; even Mozilla needed years to build pdf.js |
| Markdown AST | Regex-based markdown parser | unified + remark-parse | Markdown has edge cases everywhere (nested lists, HTML blocks, link references). remark handles them all. |
| Image format conversion | Manual pixel buffer to PNG | sharp | Image encoding has compression, color space, and metadata concerns. sharp wraps libvips for correctness. |
| Markdown table rendering | Custom table-to-markdown | remark-stringify + remark-gfm | Table alignment, escaping, and column width calculation is tedious to get right |
| Section numbering detection | Custom regex for "1.2.3" patterns | Heuristic module combining regex + font-size analysis | Section numbering varies wildly across thesis templates; needs multiple strategies |

**Key insight:** PDF parsing is deceptively complex. Academic PDFs in particular vary enormously in internal structure depending on the LaTeX template, Word export settings, or other tool used to create them. No single heuristic works for all PDFs. Build a layered approach: try the cleanest signal first (font size), fall back to pattern matching (numbered headings), and always provide a "flat chapter" fallback when structure detection fails.

## Common Pitfalls

### Pitfall 1: PDF Column Text Ordering
**What goes wrong:** Two-column academic PDFs extract text left-to-right across both columns instead of reading one column top-to-bottom then the other
**Why it happens:** pdf.js extracts text in the order it appears in the PDF file, which may not match reading order
**How to avoid:** After extraction, sort text items by page, then by column (using x-coordinate clustering to detect columns), then by y-coordinate (top to bottom) within each column. Detect column boundaries by finding a bimodal distribution in x-positions.
**Warning signs:** Extracted text has sentences that don't make sense -- words from adjacent columns are interleaved

### Pitfall 2: Font Size Varies Across PDF Producers
**What goes wrong:** Heading detection based on absolute font size thresholds fails for different thesis templates
**Why it happens:** Some templates use 14pt headings, others use 12pt bold, others use 11pt uppercase. Absolute thresholds don't generalize.
**How to avoid:** Use relative font-size analysis. Find the most common font size (body text), then classify anything significantly larger as a heading candidate. Also look for bold font names (often contain "Bold" or "Bd" in fontName) and text patterns (numbered headings like "Chapter 1" or "1.2.3").
**Warning signs:** Structure detection works on one thesis but fails completely on another

### Pitfall 3: Footnotes Mixed with Body Text
**What goes wrong:** Footnotes appear inline with body text instead of at the bottom of their section
**Why it happens:** PDF text extraction doesn't inherently distinguish footnotes from body text
**How to avoid:** Detect footnotes by position (bottom portion of page), font size (typically smaller than body), and superscript reference numbers. Match footnote markers in body text to footnote text by number.
**Warning signs:** Small-font text fragments appearing in the middle of paragraphs

### Pitfall 4: Table Structure Lost in Text Extraction
**What goes wrong:** Table data becomes a jumbled stream of text with no row/column structure
**Why it happens:** `extractText()` flattens all text; tables need coordinate-based reconstruction
**How to avoid:** Use `getDocumentProxy` to get text items with positions. Cluster items into rows (similar y-coordinates) and columns (similar x-coordinates). Reconstruct table grid from clusters. Convert to markdown table format.
**Warning signs:** Numbers and labels from tables appearing as random text in body paragraphs

### Pitfall 5: Image Extraction Memory Issues
**What goes wrong:** Large PDFs with many high-resolution images cause out-of-memory errors
**Why it happens:** `extractImages()` loads raw pixel data (width * height * channels bytes per image) into memory
**How to avoid:** Process images one page at a time, write to disk immediately with sharp, release references. Set reasonable size limits (skip images below a minimum size threshold that are likely icons/decorations, not figures).
**Warning signs:** Process crashes on large theses, works fine on short test documents

### Pitfall 6: Markdown Heading Hierarchy Inconsistency
**What goes wrong:** Section splitting produces wrong nesting when thesis uses inconsistent heading levels (e.g., jumps from h1 to h3)
**Why it happens:** Some thesis authors skip heading levels or use them inconsistently
**How to avoid:** Normalize heading hierarchy before splitting. Treat the actual heading levels as relative, not absolute. The first heading encountered sets the "chapter" level, next lower level is "section", etc.
**Warning signs:** Some chapters have deeply nested sections while others are flat, despite similar content structure

## Code Examples

Verified patterns from official sources:

### PDF Text Extraction with unpdf
```typescript
// Source: https://github.com/unjs/unpdf README
import { extractText, getDocumentProxy } from 'unpdf';
import { readFileSync } from 'fs';

const buffer = readFileSync('thesis.pdf');

// High-level: get text per page
const { totalPages, text } = await extractText(buffer, { mergePages: false });
// text is string[] — one entry per page

// Low-level: get text items with position/font for heading detection
const pdf = await getDocumentProxy(buffer);
for (let i = 1; i <= pdf.numPages; i++) {
  const page = await pdf.getPage(i);
  const content = await page.getTextContent();
  for (const item of content.items) {
    if ('str' in item) {
      const fontSize = Math.abs(item.transform[0]);
      const x = item.transform[4];
      const y = item.transform[5];
      const fontName = item.fontName;
      // Use fontSize, x, y, fontName for structure detection
    }
  }
}
```

### PDF Image Extraction with unpdf + sharp
```typescript
// Source: https://github.com/unjs/unpdf README
import { extractImages, getDocumentProxy } from 'unpdf';
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const pdf = await getDocumentProxy(buffer);
const imagesDir = join('.defence', 'thesis', 'images');
mkdirSync(imagesDir, { recursive: true });

for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
  const images = await extractImages(pdf, pageNum);
  for (let idx = 0; idx < images.length; idx++) {
    const img = images[idx];
    // img.data is Uint8ClampedArray, img.width, img.height, img.channels
    const channels = img.channels as 1 | 3 | 4;
    await sharp(Buffer.from(img.data), {
      raw: { width: img.width, height: img.height, channels },
    })
      .png()
      .toFile(join(imagesDir, `page${pageNum}-img${idx + 1}.png`));
  }
}
```

### Markdown Parsing and Section Splitting
```typescript
// Source: unified/remark-parse official docs
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { visit } from 'unist-util-visit';
import type { Root, Heading, RootContent } from 'mdast';

const processor = unified().use(remarkParse).use(remarkGfm);
const tree = processor.parse(markdownContent) as Root;

// Extract sections by splitting at heading boundaries
function splitSections(tree: Root): Array<{ heading: string; depth: number; children: RootContent[] }> {
  const sections: Array<{ heading: string; depth: number; children: RootContent[] }> = [];
  let current: RootContent[] = [];
  let currentHeading = '';
  let currentDepth = 0;

  for (const child of tree.children) {
    if (child.type === 'heading') {
      if (current.length > 0 || currentHeading) {
        sections.push({ heading: currentHeading, depth: currentDepth, children: current });
      }
      const headingNode = child as Heading;
      currentHeading = headingNode.children
        .filter((c): c is { type: 'text'; value: string } => c.type === 'text')
        .map(c => c.value)
        .join('');
      currentDepth = headingNode.depth;
      current = [child];
    } else {
      current.push(child);
    }
  }
  if (current.length > 0 || currentHeading) {
    sections.push({ heading: currentHeading, depth: currentDepth, children: current });
  }
  return sections;
}

// Convert a section's AST nodes back to markdown string
const stringify = unified().use(remarkStringify).use(remarkGfm);
function sectionToMarkdown(children: RootContent[]): string {
  const root: Root = { type: 'root', children };
  return stringify.stringify(root);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| pdf-parse (pdf.js v2 wrapper) | unpdf (pdf.js v5.4 wrapper) | 2024-2025 | Better TypeScript, ESM, image extraction, maintained by UnJS |
| Manual pdf.js setup with canvas polyfills | unpdf serverless build with zero deps | 2024 | No more canvas/node-canvas headaches for text extraction |
| regex-based markdown heading detection | unified/remark-parse AST approach | Stable since ~2020 | Handles all markdown edge cases, plugin ecosystem |
| Custom section splitting logic | mdast AST traversal with unist-util-visit | Stable since ~2020 | Reliable, tested, handles nested structures |

**Deprecated/outdated:**
- **pdf-parse v1.x:** Wrapped an old pdf.js version, no image extraction, no position metadata. Still widely used (2M downloads/week) but unpdf is the modern replacement.
- **pdf.js-extract:** Last release Nov 2022 (v0.2.1). Still functional but not actively maintained.
- **canvas / node-canvas:** Was required for pdf.js image rendering. @napi-rs/canvas is the modern replacement (zero system deps, pre-built binaries, no node-gyp).

## Open Questions

1. **How well does unpdf handle heavily formatted academic PDFs?**
   - What we know: unpdf wraps pdf.js v5.4 which powers Firefox's PDF viewer and handles most PDFs well
   - What's unclear: Edge cases with specific LaTeX templates, unusual column layouts, or scanned PDFs (no OCR support)
   - Recommendation: Build robust fallback behavior -- if structure detection fails, fall back to page-level chunks with a warning

2. **Optimal font-size threshold for heading detection**
   - What we know: Body text is the most common font size; headings are larger
   - What's unclear: The exact ratio/threshold that works across different thesis templates
   - Recommendation: Use a configurable multiplier (e.g., 1.2x body size = heading candidate) and look for multiple signals (size + bold + numbering pattern)

3. **unpdf extractImages() reliability across PDF producers**
   - What we know: It works with standard embedded images. Returns raw pixel data with dimensions.
   - What's unclear: How it handles vector graphics, charts rendered as paths, or embedded EPS figures
   - Recommendation: Wrap image extraction in try/catch per page; log warnings for failed extractions; document that some figure types may not extract cleanly

4. **References/bibliography section detection**
   - What we know: Need to extract into a separate file for Phase 4 literature gap agent
   - What's unclear: Reliable detection of where the references section starts (especially in PDFs)
   - Recommendation: Look for heading containing "References", "Bibliography", or "Works Cited"; fall back to last major section of the document

## Discretion Recommendations

Based on research findings, here are recommendations for areas left to Claude's discretion:

### Section file naming convention
**Recommendation:** Numbered with title slugs, e.g., `01-introduction.md`, `02-01-literature-review.md`
**Rationale:** Numbers preserve order; slugs aid human readability when browsing `.defence/thesis/`. The slug comes from the heading text, lowercased and hyphenated.

### Canonical source for agents
**Recommendation:** JSON is canonical (`thesis.json`), markdown files are for human review
**Rationale:** JSON is machine-parseable, allows agents to query sections by ID, section number, or heading. Markdown files are a convenience for the candidate to verify parsing quality.

### Short section handling
**Recommendation:** Sections shorter than ~100 words should be merged with the next section (parent-child grouping) rather than standing alone as a chunk
**Rationale:** Very short sections provide insufficient context for meaningful analysis by downstream agents. The merge preserves the section's identity in the structure map but groups it for analysis.

### Image extraction fallback
**Recommendation:** If `extractImages()` fails for a page, log a warning and continue. If `sharp` conversion fails, save the raw data with metadata for manual inspection. Never fail the entire parse due to image extraction errors.
**Rationale:** Image extraction is a best-effort enhancement. The core value is text extraction and structure detection.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | `vitest.config.ts` (exists, globals: true) |
| Quick run command | `npx vitest run src/thesis/` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| THES-01 | PDF text extraction produces non-empty text | unit | `npx vitest run src/thesis/pdf/extractor.test.ts -t "extracts text"` | No -- Wave 0 |
| THES-02 | Markdown parsing produces section structure | unit | `npx vitest run src/thesis/markdown/extractor.test.ts -t "parses markdown"` | No -- Wave 0 |
| THES-03 | Chapter/section structure matches expected hierarchy | unit | `npx vitest run src/thesis/pdf/structure.test.ts -t "detects headings"` | No -- Wave 0 |
| THES-04 | Academic features: columns, footnotes, captions handled | integration | `npx vitest run src/thesis/pdf/extractor.test.ts -t "academic features"` | No -- Wave 0 |
| THES-05 | Chunking produces section-level files in .defence/thesis/ | integration | `npx vitest run src/thesis/chunker.test.ts -t "chunks sections"` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/thesis/`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/thesis/pdf/extractor.test.ts` -- covers THES-01, THES-04
- [ ] `src/thesis/markdown/extractor.test.ts` -- covers THES-02
- [ ] `src/thesis/pdf/structure.test.ts` -- covers THES-03
- [ ] `src/thesis/chunker.test.ts` -- covers THES-05
- [ ] `src/thesis/parser.test.ts` -- covers format detection and dispatch
- [ ] `test/fixtures/sample.pdf` -- small test PDF with headings, a table, a footnote, and an image
- [ ] `test/fixtures/sample.md` -- small test markdown with heading hierarchy
- [ ] Framework install: `npm install unpdf unified remark-parse remark-stringify remark-gfm sharp unist-util-visit && npm install -D @types/mdast`

## Sources

### Primary (HIGH confidence)
- [unpdf GitHub](https://github.com/unjs/unpdf) -- API documentation, function signatures, pdf.js v5.4 bundle, image extraction API, TypeScript types
- [unified/remark-parse](https://unifiedjs.com/explore/package/remark-parse/) -- mdast AST format, remark-parse v11, TypeScript support
- [unist-util-visit](https://github.com/syntax-tree/unist-util-visit) -- AST traversal patterns, TypeScript types
- [sharp documentation](https://sharp.pixelplumbing.com/) -- Raw pixel to PNG conversion, buffer handling
- [Mozilla pdf.js issues #8096, #8276](https://github.com/mozilla/pdf.js/issues/8096) -- transform array interpretation, font size extraction from transform[0]

### Secondary (MEDIUM confidence)
- [PkgPulse comparison](https://www.pkgpulse.com/blog/unpdf-vs-pdf-parse-vs-pdfjs-dist-pdf-parsing-extraction-nodejs-2026) -- Library comparison, download stats, use case recommendations
- [Strapi 7 PDF libraries](https://strapi.io/blog/7-best-javascript-pdf-parsing-libraries-nodejs-2025) -- Ecosystem overview, library capabilities
- [markdown-tree-parser](https://github.com/ksylvan/markdown-tree-parser) -- Section extraction patterns (used as reference, not as dependency)

### Tertiary (LOW confidence)
- Font-size heading detection heuristics -- derived from multiple community discussions and academic papers; specific threshold values need empirical validation with real thesis PDFs
- Table detection from coordinate clustering -- theoretical approach from pdf.js community; may need iteration

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- unpdf is well-documented with clear API; unified/remark is the established ecosystem for markdown ASTs
- Architecture: HIGH -- Pattern follows existing project conventions (discriminated unions, file-based output); file structure is straightforward
- Pitfalls: MEDIUM -- PDF column/footnote/table handling pitfalls are well-known but the specific heuristic thresholds need empirical tuning
- Heading detection: MEDIUM -- Font-size heuristic is the standard approach but behavior varies across PDF producers; will need fallback strategies

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (30 days -- libraries are stable, no rapid breaking changes expected)
