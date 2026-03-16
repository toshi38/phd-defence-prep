import {
  normalizeTitle,
  titleSimilarity,
  TITLE_SIMILARITY_THRESHOLD,
} from "./dedup.js";
import type { Publication } from "./types.js";

/**
 * Regex to extract DOIs from reference strings.
 * Matches the standard "10.XXXX/..." format.
 */
const DOI_REGEX = /\b(10\.\d{4,}(?:\.\d+)*\/[^\s,;)\]]+)/gi;

/**
 * Regex to extract PubMed IDs from reference strings.
 */
const PMID_REGEX = /\bPMID:\s*(\d{7,8})\b/gi;

/**
 * Normalize a DOI for comparison: lowercase and strip trailing punctuation.
 */
function normalizeDoi(doi: string): string {
  return doi.toLowerCase().replace(/[.,;)\]]+$/, "");
}

/**
 * Extract DOIs from raw thesis reference strings.
 *
 * Scans each reference for DOI patterns, normalizes them (lowercase,
 * strip trailing punctuation), and returns a Map of normalized DOI
 * to the full reference string it was found in.
 */
export function extractDoisFromReferences(
  references: string[]
): Map<string, string> {
  const doiMap = new Map<string, string>();

  for (const ref of references) {
    // Reset regex lastIndex for each reference
    DOI_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = DOI_REGEX.exec(ref)) !== null) {
      const normalizedDoi = normalizeDoi(match[1]);
      doiMap.set(normalizedDoi, ref);
    }
  }

  return doiMap;
}

/**
 * Extract PubMed IDs from raw thesis reference strings.
 *
 * Scans each reference for PMID patterns and returns a Map of
 * PMID string to the full reference string it was found in.
 */
export function extractPmidsFromReferences(
  references: string[]
): Map<string, string> {
  const pmidMap = new Map<string, string>();

  for (const ref of references) {
    PMID_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = PMID_REGEX.exec(ref)) !== null) {
      pmidMap.set(match[1], ref);
    }
  }

  return pmidMap;
}

/**
 * Parse a raw reference string into structured components for fuzzy matching.
 *
 * Extracts:
 * - Author surnames (words before first parenthesized year or first 4-digit year)
 * - Year (4-digit number between 1900-2099)
 * - Title words (normalized, from the portion after year up to next period)
 */
export function parseFuzzyReference(ref: string): {
  authors: string[];
  year: number | null;
  titleWords: string[];
} {
  // Extract year (4-digit number between 1900-2099)
  const yearMatch = ref.match(/\b((?:19|20)\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

  // Extract authors: text before the year (or the opening parenthesis before year)
  let authorText = "";
  if (yearMatch) {
    const yearIndex = ref.indexOf(yearMatch[0]);
    // Check if year is in parentheses like (2023)
    const parenIndex = ref.lastIndexOf("(", yearIndex);
    const cutoff = parenIndex >= 0 && yearIndex - parenIndex <= 6 ? parenIndex : yearIndex;
    authorText = ref.substring(0, cutoff);
  } else {
    // No year found; take text before first period as author section
    const firstPeriod = ref.indexOf(".");
    authorText = firstPeriod > 0 ? ref.substring(0, firstPeriod) : ref;
  }

  // Parse author surnames: words that look like surnames (capitalized, before commas/&)
  const authors = extractSurnames(authorText);

  // Extract title: text after year+closing-paren+period or year+period, up to next period
  let titleText = "";
  if (yearMatch) {
    const yearIndex = ref.indexOf(yearMatch[0]);
    const afterYear = ref.substring(yearIndex + yearMatch[0].length);
    // Skip past "). " or ". " patterns
    const titleStart = afterYear.match(/^[).\s]+/);
    const titleBegin = titleStart
      ? afterYear.substring(titleStart[0].length)
      : afterYear;
    // Title ends at the next period followed by space or end
    const periodMatch = titleBegin.match(/^([^.]+)/);
    titleText = periodMatch ? periodMatch[1] : titleBegin;
  }

  const titleWords = normalizeTitle(titleText)
    .split(" ")
    .filter(Boolean);

  return { authors, year, titleWords };
}

/**
 * Extract surnames from an author text segment.
 * Handles patterns like "Smith, J., & Doe, R." or "Smith J and Doe R"
 */
function extractSurnames(text: string): string[] {
  const surnames: string[] = [];
  // Split by common author separators
  const parts = text.split(/[,&;]|\band\b/i);

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    // Take the first word as a potential surname if it starts with uppercase
    const words = trimmed.split(/\s+/);
    const firstWord = words[0];
    if (firstWord && /^[A-Z]/.test(firstWord) && firstWord.length > 1) {
      // Skip common non-name words
      if (!["The", "In", "On", "Of", "For", "Et"].includes(firstWord)) {
        surnames.push(firstWord);
      }
    }
  }

  return [...new Set(surnames)]; // Deduplicate
}

/**
 * Extract last name from a publication author string.
 * Handles "Last, First" and "First Last" formats.
 */
function pubAuthorLastName(author: string): string {
  if (author.includes(",")) {
    return author.split(",")[0].trim().toLowerCase();
  }
  const parts = author.trim().split(/\s+/);
  return parts[parts.length - 1].toLowerCase();
}

/**
 * Find opponent publications that are NOT cited in the thesis.
 *
 * Matching logic:
 * 1. DOI exact match (normalized) -- publication IS cited
 * 2. PMID exact match -- publication IS cited
 * 3. Fuzzy match: title similarity >= 0.85, first author last name match,
 *    year match -- publication IS cited
 * 4. No match found -- publication is UNCITED
 */
export function findUncitedPapers(
  publications: Publication[],
  thesisReferences: string[]
): Publication[] {
  // Pre-build indexes from thesis references
  const doiMap = extractDoisFromReferences(thesisReferences);
  const pmidMap = extractPmidsFromReferences(thesisReferences);
  const parsedRefs = thesisReferences.map(parseFuzzyReference);

  const uncited: Publication[] = [];

  for (const pub of publications) {
    // Check 1: DOI match
    if (pub.doi) {
      const normalizedPubDoi = normalizeDoi(pub.doi);
      if (doiMap.has(normalizedPubDoi)) {
        continue; // Cited
      }
    }

    // Check 2: PMID match
    if (pub.pmid) {
      if (pmidMap.has(pub.pmid)) {
        continue; // Cited
      }
    }

    // Check 3: Fuzzy title + author + year match
    let fuzzyCited = false;
    const pubFirstAuthor =
      pub.authors.length > 0
        ? pubAuthorLastName(pub.authors[0])
        : null;

    for (const parsed of parsedRefs) {
      // Year must match (both non-null)
      if (pub.year === null || parsed.year === null) continue;
      if (pub.year !== parsed.year) continue;

      // First author must match
      if (!pubFirstAuthor) continue;
      const refHasMatchingAuthor = parsed.authors.some(
        (surname) => surname.toLowerCase() === pubFirstAuthor
      );
      if (!refHasMatchingAuthor) continue;

      // Title similarity check
      const refTitle = parsed.titleWords.join(" ");
      if (!refTitle) continue;
      const sim = titleSimilarity(pub.title, refTitle);
      if (sim >= TITLE_SIMILARITY_THRESHOLD) {
        fuzzyCited = true;
        break;
      }
    }

    if (!fuzzyCited) {
      uncited.push(pub);
    }
  }

  return uncited;
}
