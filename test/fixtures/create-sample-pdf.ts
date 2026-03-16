/**
 * Generates a sample PDF test fixture with headings, body text, a table, a footnote, and varied font sizes.
 * Run: npx tsx test/fixtures/create-sample-pdf.ts
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function createSamplePdf(): Promise<void> {
  const doc = await PDFDocument.create();
  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);

  // --- Page 1: Title and Chapter 1 ---
  const page1 = doc.addPage([612, 792]); // US Letter
  let y = 720;

  // Title - 24pt
  page1.drawText('Sample Thesis', {
    x: 72,
    y,
    size: 24,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });
  y -= 50;

  // Chapter heading - 18pt
  page1.drawText('Chapter 1: Introduction', {
    x: 72,
    y,
    size: 18,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });
  y -= 30;

  // Body text - 12pt
  const bodyLines = [
    'This thesis presents a comprehensive study of machine learning',
    'techniques applied to natural language processing tasks.',
    'The research covers transformer architectures and attention mechanisms.',
    'We evaluate performance across multiple benchmark datasets.',
    'Our approach demonstrates significant improvements over baseline methods.',
  ];
  for (const line of bodyLines) {
    page1.drawText(line, {
      x: 72,
      y,
      size: 12,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
    y -= 18;
  }

  // --- Page 2: Section 1.1 with table and footnote ---
  const page2 = doc.addPage([612, 792]);
  y = 720;

  // Section heading - 14pt bold
  page2.drawText('1.1 Background', {
    x: 72,
    y,
    size: 14,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });
  y -= 26;

  // Body text - 12pt
  const bgLines = [
    'Natural language processing has evolved significantly in recent years.',
    'The introduction of transformer models has revolutionized the field.',
    'This section provides background on the key developments.',
  ];
  for (const line of bgLines) {
    page2.drawText(line, {
      x: 72,
      y,
      size: 12,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
    y -= 18;
  }
  y -= 10;

  // Table - header row
  const tableStartY = y;
  const col1x = 100;
  const col2x = 250;
  const col3x = 400;

  page2.drawText('Model', { x: col1x, y, size: 12, font: helveticaBold });
  page2.drawText('Accuracy', { x: col2x, y, size: 12, font: helveticaBold });
  page2.drawText('F1 Score', { x: col3x, y, size: 12, font: helveticaBold });
  y -= 18;

  // Table - data row 1
  page2.drawText('BERT', { x: col1x, y, size: 12, font: helvetica });
  page2.drawText('92.3', { x: col2x, y, size: 12, font: helvetica });
  page2.drawText('91.8', { x: col3x, y, size: 12, font: helvetica });
  y -= 18;

  // Table - data row 2
  page2.drawText('GPT-2', { x: col1x, y, size: 12, font: helvetica });
  page2.drawText('89.7', { x: col2x, y, size: 12, font: helvetica });
  page2.drawText('88.4', { x: col3x, y, size: 12, font: helvetica });
  y -= 18;

  // Table - data row 3
  page2.drawText('T5', { x: col1x, y, size: 12, font: helvetica });
  page2.drawText('94.1', { x: col2x, y, size: 12, font: helvetica });
  page2.drawText('93.5', { x: col3x, y, size: 12, font: helvetica });

  // Footnote at bottom of page - 9pt
  page2.drawText('1. See Smith et al. (2023) for a comprehensive survey of transformer models.', {
    x: 72,
    y: 60,
    size: 9,
    font: helvetica,
    color: rgb(0.3, 0.3, 0.3),
  });

  // --- Page 3: Chapter 2 ---
  const page3 = doc.addPage([612, 792]);
  y = 720;

  // Chapter heading - 18pt
  page3.drawText('Chapter 2: Methods', {
    x: 72,
    y,
    size: 18,
    font: helveticaBold,
    color: rgb(0, 0, 0),
  });
  y -= 30;

  // Body text - 12pt
  const methodLines = [
    'This chapter describes the methodology used in our research.',
    'We employ a multi-stage approach combining supervised and unsupervised learning.',
    'The experimental setup follows established best practices in the field.',
    'We use cross-validation to ensure robustness of our results.',
  ];
  for (const line of methodLines) {
    page3.drawText(line, {
      x: 72,
      y,
      size: 12,
      font: helvetica,
      color: rgb(0, 0, 0),
    });
    y -= 18;
  }

  const pdfBytes = await doc.save();
  const outputPath = join(__dirname, 'sample.pdf');
  writeFileSync(outputPath, pdfBytes);
  console.log(`Generated sample PDF at: ${outputPath} (${pdfBytes.length} bytes)`);
}

createSamplePdf().catch(console.error);
