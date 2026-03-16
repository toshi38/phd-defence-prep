---
phase: 03-opponent-research
plan: 02
subsystem: opponent
tags: [orcid, profile-writer, markdown, json, dual-output, barrel-exports, typescript]

# Dependency graph
requires:
  - phase: 03-opponent-research
    provides: "Publication, OpponentProfile, and all type contracts from Plan 01"
  - phase: 02-thesis-parsing
    provides: "Dual-output pattern (JSON canonical + markdown for humans) from thesis writer"
provides:
  - "ORCID public API client for fetching researcher profiles (name, bio, positions, works)"
  - "Opponent profile writer producing dual output (markdown + JSON) in .defence/opponent/{slug}/"
  - "Opponent slug utility for filesystem-safe directory names"
  - "Complete barrel exports for the opponent module (types, dedup, references, orcid, slug, writer)"
affects: [03-opponent-research, 04-overlap-analysis]

# Tech tracking
tech-stack:
  added: []
  patterns: [orcid-public-api, dual-output-profiles, barrel-exports]

key-files:
  created:
    - src/opponent/orcid.ts
    - src/opponent/orcid.test.ts
    - src/opponent/slug.ts
    - src/opponent/writer.ts
    - src/opponent/writer.test.ts
    - src/opponent/index.ts
  modified: []

key-decisions:
  - "ORCID v3.0 public API used via direct fetch (no auth, no MCP needed)"
  - "Profile writer follows Phase 2 dual-output pattern: JSON canonical + markdown for humans"
  - "Barrel exports provide single import point for entire opponent module"

patterns-established:
  - "ORCID safe navigation: safeGet helper for deeply nested JSON paths"
  - "Dual-output opponent profiles: .defence/opponent/{slug}/opponent-profile.{md,json}"
  - "Profile writer uses discriminated union return type for success/error"

requirements-completed: [OPPO-04, OPPO-05, OPPO-06]

# Metrics
duration: 4min
completed: 2026-03-16
---

# Phase 3 Plan 02: ORCID Client, Profile Writer, and Barrel Exports Summary

**ORCID public API client fetching researcher profiles from pub.orcid.org/v3.0/, profile writer producing 7-section markdown + JSON dual output, and complete barrel exports for opponent module**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-16T19:49:42Z
- **Completed:** 2026-03-16T19:54:27Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- ORCID public API client extracts name, bio, current positions, and works (with DOIs/PMIDs) from deeply nested v3.0 JSON responses
- Profile writer generates comprehensive 7-section markdown (bio, research themes, methodological preferences, thesis-relevant papers, uncited relevant papers, full publication list, data sources) plus companion JSON
- Barrel index.ts provides clean public API re-exporting all 6 opponent submodules (types, dedup, references, orcid, slug, writer)
- 32 new tests passing (14 orcid + 18 writer), 63 total opponent module tests, 161 full suite with zero regressions

## Task Commits

Each task was committed atomically:

1. **Task 1: ORCID public API client and slug utility** - `385cf52` (feat)
2. **Task 2: Profile writer (markdown + JSON) and barrel exports** - `c216d68` (feat)

_Both tasks followed TDD: tests written first (RED), implementation added (GREEN)._

## Files Created/Modified
- `src/opponent/orcid.ts` - ORCID v3.0 public API client with fetchOrcidProfile and parseOrcidResponse
- `src/opponent/orcid.test.ts` - 14 unit tests for ORCID client (parsing, fetch mocking, error handling)
- `src/opponent/slug.ts` - opponentSlug utility for filesystem-safe name conversion
- `src/opponent/writer.ts` - Profile writer producing dual output (markdown + JSON) in .defence/opponent/{slug}/
- `src/opponent/writer.test.ts` - 18 unit tests for profile writer (format sections, filesystem operations, error handling)
- `src/opponent/index.ts` - Barrel exports for entire opponent module

## Decisions Made
- ORCID v3.0 public API used via direct fetch with Accept: application/json header (no auth required for public data, no MCP server needed)
- Profile writer follows Phase 2 dual-output pattern: JSON is canonical data for downstream agents, markdown is for human review
- Barrel exports use named exports (not default) for tree-shaking and explicit API surface
- safeGet helper handles deeply nested ORCID JSON without runtime errors on missing paths

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- ORCID client ready for integration in the opponent researcher subagent (Plan 03-03)
- Profile writer ready to receive completed OpponentProfile objects from the subagent
- Barrel exports enable clean `import { fetchOrcidProfile, writeOpponentProfile } from "./opponent/index.js"`
- All type contracts, deduplication, reference matching, ORCID, and writing utilities are now complete -- Plan 03-03 (subagent) can orchestrate them

## Self-Check: PASSED

All 6 created files verified on disk. Both task commits (385cf52, c216d68) verified in git log.

---
*Phase: 03-opponent-research*
*Completed: 2026-03-16*
