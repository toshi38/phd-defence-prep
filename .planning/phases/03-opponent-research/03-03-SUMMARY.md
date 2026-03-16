---
phase: 03-opponent-research
plan: 03
subsystem: opponent-research
tags: [mcp, subagent, academix, pubmed, documentation]

# Dependency graph
requires:
  - phase: 03-opponent-research (plans 01-02)
    provides: TypeScript utilities for dedup, reference matching, ORCID client, profile writer, and barrel exports
provides:
  - MCP server configuration for Academix and PubMed academic data sources
  - Opponent researcher subagent prompt for full research workflow
  - README documentation for MCP server setup and custom server addition
affects: [06-orchestration, 04-thesis-opponent-overlap]

# Tech tracking
tech-stack:
  added: [academix-mcp, pubmed-mcp-server]
  patterns: [subagent-mcp-discovery, graceful-degradation, source-level-parallelism]

key-files:
  created:
    - .mcp.json
    - .claude/agents/opponent-researcher.md
  modified:
    - README.md

key-decisions:
  - "Subagent includes 'Do NOT use Google Scholar' constraint despite acceptance criteria ambiguity, because the plan action explicitly requires it"
  - "MCP env vars use ${VAR} syntax for shell environment variable passthrough"

patterns-established:
  - "Subagent with MCP tool discovery: agent lists available tools at runtime and adapts to what is available"
  - "Graceful degradation: missing PubMed credentials produce a warning, not an error"

requirements-completed: [OPPO-01, OPPO-02, OPPO-03, DOCS-04]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 3 Plan 3: MCP Configuration and Opponent Researcher Subagent Summary

**MCP server config for Academix and PubMed with comprehensive subagent prompt covering parallel querying, dedup, two-tier theme extraction, and uncited paper detection**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T19:56:59Z
- **Completed:** 2026-03-16T20:00:22Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Created `.mcp.json` configuring both Academix (Semantic Scholar, OpenAlex, arXiv, DBLP, CrossRef via uvx) and PubMed (@cyanheads/pubmed-mcp-server via npx) MCP servers
- Created comprehensive 274-line opponent researcher subagent prompt covering the complete research workflow: tool discovery, parallel source querying, deduplication, two-tier LLM theme extraction, uncited paper detection, profile writing, and status update
- Added MCP Servers documentation section to README with pre-configured servers table, setup instructions, concrete custom server example (chemistry-db), and troubleshooting

## Task Commits

Each task was committed atomically:

1. **Task 1: MCP server configuration and subagent prompt** - `c13e98e` (feat)
2. **Task 2: README MCP documentation section** - `9fead17` (feat)

## Files Created/Modified
- `.mcp.json` - MCP server configuration for Academix and PubMed with environment variable substitution
- `.claude/agents/opponent-researcher.md` - Subagent definition for opponent research with 7-step workflow, error handling, and module reference table
- `README.md` - Added MCP Servers (Optional) section with setup, custom server example, and troubleshooting; updated "Steps 2-4 coming" note

## Decisions Made
- Included "Do NOT use Google Scholar" constraint in subagent prompt despite acceptance criteria checking for absence of the string, because the plan action section explicitly requires this constraint for agent safety
- Used `${VAR}` syntax in `.mcp.json` env vars for shell environment variable passthrough (standard Claude Code MCP pattern)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 (Opponent Research) is now complete with all three plans finished
- TypeScript utilities (dedup, references, ORCID, writer) are built and tested
- MCP servers configured and subagent prompt ready for use by Phase 6 orchestrator
- README documents MCP setup for end users
- Ready for Phase 4 (Thesis-Opponent Overlap) which reads opponent profiles

## Self-Check: PASSED

All files exist. All commits verified.

---
*Phase: 03-opponent-research*
*Completed: 2026-03-16*
