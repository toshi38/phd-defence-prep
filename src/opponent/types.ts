/**
 * Data source identifiers for opponent publication retrieval.
 * Each source represents an academic database or registry.
 */
export type DataSource =
  | "semantic_scholar"
  | "openalex"
  | "pubmed"
  | "arxiv"
  | "crossref"
  | "dblp"
  | "orcid";

/**
 * A single academic publication with metadata from one or more sources.
 */
export interface Publication {
  title: string;
  authors: string[];
  year: number | null;
  doi: string | null;
  pmid: string | null;
  arxivId: string | null;
  abstract: string | null;
  venue: string | null;
  source: DataSource[];
  citationCount: number | null;
}

/**
 * Profile of a thesis opponent built from multiple data sources.
 */
export interface OpponentProfile {
  name: string;
  slug: string;
  institution: string | null;
  orcid: string | null;
  bio: string | null;
  currentPositions: string[];
  researchThemes: ResearchTheme[];
  methodologicalPreferences: string[];
  publications: Publication[];
  totalFound: number;
  thesisRelevantPapers: RelevantPaper[];
  uncitedRelevantPapers: UncitedPaper[];
  sourcesUsed: DataSource[];
  sourcesFailed: DataSource[];
  sourceWarnings: string[];
  researchedAt: string; // ISO 8601
  publicationCap: number;
}

/**
 * A research theme identified in an opponent's body of work.
 */
export interface ResearchTheme {
  name: string;
  description: string;
  representativePapers: string[]; // DOIs
}

/**
 * An opponent publication relevant to specific thesis sections.
 */
export interface RelevantPaper {
  publication: Publication;
  relevantToSections: string[]; // Thesis section IDs
  relevanceReason: string;
}

/**
 * An opponent publication relevant to the thesis but NOT cited by the candidate.
 * These represent potential examination angles.
 */
export interface UncitedPaper extends RelevantPaper {
  suggestedImportance: "high" | "medium" | "low";
  whyItMatters: string;
}

/**
 * Result of deduplicating a list of publications from multiple sources.
 */
export interface DeduplicationResult {
  unique: Publication[];
  duplicatesRemoved: number;
  mergeLog: Array<{
    kept: string; // DOI or title of kept publication
    merged: string; // DOI or title of merged duplicate
    reason: string;
  }>;
}
