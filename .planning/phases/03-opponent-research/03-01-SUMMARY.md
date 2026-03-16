---
phase: 03-opponent-research
plan: 01
subsystem: opponent
tags: [deduplication, jaccard-similarity, doi, pmid, fuzzy-matching, typescript]

# Dependency graph
requires:
  - phase: 02-thesis-parsing
    provides: "ThesisStructure.references (string[]) for reference matching"
provides:
  - "Publication, OpponentProfile, and 5 other type contracts for entire opponent module"
  - "Publication deduplication with DOI exact match and Jaccard fuzzy match"
  - "Thesis reference matching to detect uncited opponent papers"
affects: [03-opponent-research, 04-overlap-analysis]

# Tech tracking
tech-stack:
  added: []
  patterns: [jaccard-similarity, two-stage-deduplication, fuzzy-reference-parsing]

key-files:
  created:
    - src/opponent/types.ts
    - src/opponent/dedup.ts
    - src/opponent/dedup.test.ts
    - src/opponent/references.ts
    - src/opponent/references.test.ts
  modified: []

key-decisions:
  - "Jaccard word-token similarity at 0.85 threshold for fuzzy title matching"
  - "Two-stage dedup: DOI exact match first, then fuzzy title+author+year for non-DOI pubs"
  - "Three-stage citation detection: DOI, PMID, then fuzzy match against raw reference strings"

patterns-established:
  - "Publication type contract: all opponent module code imports from types.ts"
  - "Dedup reuse: normalizeTitle and titleSimilarity exported for use by references module"
  - "Fuzzy reference parsing: heuristic extraction of author/year/title from unstructured bibliography strings"

requirements-completed: [OPPO-07, OPPO-08]

# Metrics
duration: 4min
completed: 2026-03-16
---

# Phase 3 Plan 01: Opponent Types and Core Algorithms Summary

**Publication deduplication via DOI exact match and Jaccard title similarity, plus thesis reference matching for uncited paper detection**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-16T19:42:40Z
- **Completed:** 2026-03-16T19:47:08Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Defined all 7 type contracts (Publication, DataSource, OpponentProfile, ResearchTheme, RelevantPaper, UncitedPaper, DeduplicationResult) used by the entire opponent research module
- Implemented two-stage publication deduplication: DOI exact match (stage 1) then Jaccard title similarity >= 0.85 with first author + year match (stage 2)
- Implemented thesis reference matching that detects cited papers via DOI exact match, PMID exact match, and fuzzy title+author+year match against raw bibliography strings
- 31 unit tests passing with zero regressions across the full 129-test suite

## Task Commits

Each task was committed atomically:

1. **Task 1: Type contracts and publication deduplication** - `ac9434d` (feat)
2. **Task 2: Thesis reference matching for uncited paper detection** - `764c3ed` (feat)

_Both tasks followed TDD: tests written first (RED), implementation added (GREEN)._

## Files Created/Modified
- `src/opponent/types.ts` - All type definitions for the opponent research module (Publication, DataSource, OpponentProfile, ResearchTheme, RelevantPaper, UncitedPaper, DeduplicationResult)
- `src/opponent/dedup.ts` - Publication deduplication with DOI exact match and Jaccard fuzzy title matching
- `src/opponent/dedup.test.ts` - 16 unit tests for deduplication (DOI match, fuzzy match, edge cases)
- `src/opponent/references.ts` - DOI/PMID extraction from raw references, fuzzy reference parsing, uncited paper detection
- `src/opponent/references.test.ts` - 15 unit tests for reference matching (DOI extraction, PMID extraction, fuzzy parsing, cited/uncited detection)

## Decisions Made
- Jaccard word-token similarity at 0.85 threshold for fuzzy title matching (balances precision vs recall for academic paper titles)
- Two-stage dedup: DOI exact match first (fast, reliable), then fuzzy title+author+year for non-DOI pubs (catches duplicates across sources that lack DOI metadata)
- Three-stage citation detection: DOI, PMID, then fuzzy match against raw reference strings (handles thesis bibliographies in any citation style)
- Heuristic reference parsing extracts author surnames before year, title words after year -- works across APA, Vancouver, and similar citation formats

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All type contracts established for downstream plans (03-02 writer module, 03-03 subagent orchestration)
- Dedup and reference matching modules are pure functions with no external dependencies, ready for integration
- normalizeTitle and titleSimilarity are exported and reused by references module, establishing the pattern for shared utilities

## Self-Check: PASSED

All 5 created files verified on disk. Both task commits (ac9434d, 764c3ed) verified in git log.

---
*Phase: 03-opponent-research*
*Completed: 2026-03-16*
