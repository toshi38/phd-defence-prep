import type { Publication, DeduplicationResult } from "./types.js";

/**
 * Jaccard similarity threshold for fuzzy title matching.
 * Titles with similarity >= this value (combined with author/year match)
 * are considered duplicates.
 */
export const TITLE_SIMILARITY_THRESHOLD = 0.85;

/**
 * Normalize a title for comparison: lowercase, strip non-word non-space
 * characters, collapse whitespace, and trim.
 */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Compute Jaccard similarity between two titles based on word tokens.
 * Returns a value between 0.0 (no overlap) and 1.0 (identical word sets).
 */
export function titleSimilarity(a: string, b: string): number {
  const wordsA = new Set(normalizeTitle(a).split(" ").filter(Boolean));
  const wordsB = new Set(normalizeTitle(b).split(" ").filter(Boolean));

  if (wordsA.size === 0 && wordsB.size === 0) return 1.0;
  if (wordsA.size === 0 || wordsB.size === 0) return 0.0;

  let intersection = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) intersection++;
  }

  const union = new Set([...wordsA, ...wordsB]).size;
  return intersection / union;
}

/**
 * Normalize a DOI for comparison: lowercase and strip trailing punctuation.
 */
function normalizeDoi(doi: string): string {
  return doi.toLowerCase().replace(/[.,;)\]]+$/, "");
}

/**
 * Extract the last name of the first author.
 * Handles "Last, First" and "First Last" formats.
 */
function firstAuthorLastName(authors: string[]): string | null {
  if (authors.length === 0) return null;
  const first = authors[0];
  // "Smith, J." -> "Smith"
  if (first.includes(",")) {
    return first.split(",")[0].trim().toLowerCase();
  }
  // "John Smith" -> "Smith"
  const parts = first.trim().split(/\s+/);
  return parts[parts.length - 1].toLowerCase();
}

/**
 * Merge two publications into one, keeping non-null fields and preferring
 * the record with more data (longer abstract, more authors, etc.).
 */
function mergePublications(a: Publication, b: Publication): Publication {
  return {
    title: a.title.length >= b.title.length ? a.title : b.title,
    authors: a.authors.length >= b.authors.length ? a.authors : b.authors,
    year: a.year ?? b.year,
    doi: a.doi ?? b.doi,
    pmid: a.pmid ?? b.pmid,
    arxivId: a.arxivId ?? b.arxivId,
    abstract: pickLongerString(a.abstract, b.abstract),
    venue: a.venue ?? b.venue,
    source: [...new Set([...a.source, ...b.source])],
    citationCount: pickMax(a.citationCount, b.citationCount),
  };
}

function pickLongerString(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return a.length >= b.length ? a : b;
}

function pickMax(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

/**
 * Deduplicate publications from multiple sources.
 *
 * Stage 1: Group by normalized DOI (exact match). Merge groups into a single
 * publication, unioning sources and keeping non-null fields.
 *
 * Stage 2: For remaining publications without a DOI match, compare using
 * normalized title similarity >= 0.85 AND first author last name match
 * AND year match. Merge matches.
 *
 * @returns Unique publications, count of duplicates removed, and detailed merge log.
 */
export function deduplicatePublications(
  pubs: Publication[]
): DeduplicationResult {
  if (pubs.length === 0) {
    return { unique: [], duplicatesRemoved: 0, mergeLog: [] };
  }

  const mergeLog: DeduplicationResult["mergeLog"] = [];

  // Stage 1: DOI-based deduplication
  const doiGroups = new Map<string, Publication[]>();
  const noDoi: Publication[] = [];

  for (const pub of pubs) {
    if (pub.doi) {
      const normalizedDoi = normalizeDoi(pub.doi);
      const group = doiGroups.get(normalizedDoi);
      if (group) {
        group.push(pub);
      } else {
        doiGroups.set(normalizedDoi, [pub]);
      }
    } else {
      noDoi.push(pub);
    }
  }

  // Merge DOI groups
  const afterDoiDedup: Publication[] = [];
  for (const [, group] of doiGroups) {
    let merged = group[0];
    for (let i = 1; i < group.length; i++) {
      mergeLog.push({
        kept: merged.doi ?? merged.title,
        merged: group[i].doi ?? group[i].title,
        reason: "DOI match",
      });
      merged = mergePublications(merged, group[i]);
    }
    afterDoiDedup.push(merged);
  }

  // Stage 2: Fuzzy title + author + year matching for non-DOI pubs
  const allRemaining = [...afterDoiDedup, ...noDoi];
  const used = new Set<number>();
  const finalUnique: Publication[] = [];

  for (let i = 0; i < allRemaining.length; i++) {
    if (used.has(i)) continue;

    let current = allRemaining[i];
    for (let j = i + 1; j < allRemaining.length; j++) {
      if (used.has(j)) continue;

      const candidate = allRemaining[j];

      // Both already have DOIs that were different (would have been caught in stage 1)
      // Only fuzzy match if at least one lacks a DOI
      if (current.doi && candidate.doi) continue;

      const sim = titleSimilarity(current.title, candidate.title);
      if (sim < TITLE_SIMILARITY_THRESHOLD) continue;

      const authorA = firstAuthorLastName(current.authors);
      const authorB = firstAuthorLastName(candidate.authors);
      if (!authorA || !authorB || authorA !== authorB) continue;

      if (current.year !== candidate.year) continue;

      // All criteria met -- merge
      mergeLog.push({
        kept: current.doi ?? current.title,
        merged: candidate.doi ?? candidate.title,
        reason: `Fuzzy match: title similarity ${sim.toFixed(2)}, same first author, same year`,
      });
      current = mergePublications(current, candidate);
      used.add(j);
    }

    finalUnique.push(current);
  }

  return {
    unique: finalUnique,
    duplicatesRemoved: pubs.length - finalUnique.length,
    mergeLog,
  };
}
