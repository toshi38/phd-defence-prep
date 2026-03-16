import type { PdfTextItem } from './extractor.js';

export interface DetectedTable {
  page: number;
  rows: string[][];
  startY: number;
  endY: number;
}

/**
 * Cluster values within a tolerance. Returns sorted unique cluster centers.
 */
function clusterValues(values: number[], tolerance: number): number[] {
  if (values.length === 0) return [];
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];

  for (let i = 1; i < sorted.length; i++) {
    const lastCluster = clusters[clusters.length - 1];
    const lastVal = lastCluster[lastCluster.length - 1];
    if (sorted[i] - lastVal <= tolerance) {
      lastCluster.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }

  return clusters.map((c) => c.reduce((a, b) => a + b, 0) / c.length);
}

/**
 * Find the closest cluster center for a value.
 */
function findCluster(value: number, centers: number[]): number {
  let minDist = Infinity;
  let closest = 0;
  for (let i = 0; i < centers.length; i++) {
    const dist = Math.abs(value - centers[i]);
    if (dist < minDist) {
      minDist = dist;
      closest = i;
    }
  }
  return closest;
}

/**
 * Detect table regions from PdfTextItem coordinate clusters.
 *
 * A table is identified when at least 3 rows share the same number of
 * column-aligned items, with at least 2 columns.
 */
export function detectTables(items: PdfTextItem[]): DetectedTable[] {
  if (items.length === 0) return [];

  const tables: DetectedTable[] = [];

  // Group items by page
  const byPage = new Map<number, PdfTextItem[]>();
  for (const item of items) {
    if (!byPage.has(item.page)) byPage.set(item.page, []);
    byPage.get(item.page)!.push(item);
  }

  for (const [page, pageItems] of byPage) {
    // Cluster y-positions into rows (tolerance ~2pt)
    const yCenters = clusterValues(
      pageItems.map((i) => i.y),
      3,
    );
    // Cluster x-positions into columns (tolerance ~5pt)
    const xCenters = clusterValues(
      pageItems.map((i) => i.x),
      10,
    );

    if (xCenters.length < 2 || yCenters.length < 3) continue;

    // Build a grid: assign each item to its (row, col) cell
    const grid = new Map<string, string>();
    const rowCounts = new Map<number, number>();

    for (const item of pageItems) {
      const row = findCluster(item.y, yCenters);
      const col = findCluster(item.x, xCenters);
      const key = `${row},${col}`;
      if (!grid.has(key)) {
        grid.set(key, item.text);
        rowCounts.set(row, (rowCounts.get(row) ?? 0) + 1);
      }
    }

    // Find rows that have >= 2 columns filled
    const tableRows: number[] = [];
    for (const [row, count] of rowCounts) {
      if (count >= 2) tableRows.push(row);
    }

    // Need at least 3 rows to be considered a table
    if (tableRows.length < 3) continue;

    // Sort rows by y descending (PDF coordinates: higher y = higher on page)
    tableRows.sort((a, b) => yCenters[b] - yCenters[a]);

    // Determine columns used across table rows
    const colsUsed = new Set<number>();
    for (const row of tableRows) {
      for (let col = 0; col < xCenters.length; col++) {
        if (grid.has(`${row},${col}`)) colsUsed.add(col);
      }
    }
    const sortedCols = [...colsUsed].sort((a, b) => xCenters[a] - xCenters[b]);

    // Build row arrays
    const rows: string[][] = tableRows.map((row) =>
      sortedCols.map((col) => grid.get(`${row},${col}`) ?? ''),
    );

    tables.push({
      page,
      rows,
      startY: yCenters[tableRows[0]],
      endY: yCenters[tableRows[tableRows.length - 1]],
    });
  }

  return tables;
}

/**
 * Convert a DetectedTable to markdown table format.
 */
export function tableToMarkdown(table: DetectedTable): string {
  if (table.rows.length === 0) return '';

  const numCols = Math.max(...table.rows.map((r) => r.length));

  // Compute column widths
  const colWidths: number[] = Array.from({ length: numCols }, () => 3);
  for (const row of table.rows) {
    for (let i = 0; i < row.length; i++) {
      colWidths[i] = Math.max(colWidths[i], row[i].length);
    }
  }

  function formatRow(cells: string[]): string {
    const padded = cells.map((cell, i) => ` ${cell.padEnd(colWidths[i])} `);
    return `|${padded.join('|')}|`;
  }

  const lines: string[] = [];

  // Header row
  lines.push(formatRow(table.rows[0]));

  // Separator
  const sep = colWidths.map((w) => '-'.repeat(w + 2));
  lines.push(`|${sep.join('|')}|`);

  // Data rows
  for (let i = 1; i < table.rows.length; i++) {
    lines.push(formatRow(table.rows[i]));
  }

  return lines.join('\n') + '\n';
}
