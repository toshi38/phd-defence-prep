/**
 * Opponent research module.
 *
 * Provides types, deduplication, reference matching, ORCID data fetching,
 * slug generation, and profile output writing for opponent research.
 */

// Types
export type {
  Publication,
  DataSource,
  OpponentProfile,
  ResearchTheme,
  RelevantPaper,
  UncitedPaper,
  DeduplicationResult,
} from "./types.js";

// Deduplication
export {
  deduplicatePublications,
  normalizeTitle,
  titleSimilarity,
  TITLE_SIMILARITY_THRESHOLD,
} from "./dedup.js";

// Reference matching
export {
  extractDoisFromReferences,
  extractPmidsFromReferences,
  parseFuzzyReference,
  findUncitedPapers,
} from "./references.js";

// ORCID client
export { fetchOrcidProfile, parseOrcidResponse } from "./orcid.js";
export type { OrcidData } from "./orcid.js";

// Slug utility
export { opponentSlug } from "./slug.js";

// Profile writer
export { writeOpponentProfile, formatProfileMarkdown } from "./writer.js";
