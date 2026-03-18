---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: completed
stopped_at: Completed 08-02-PLAN.md Dynamic Agent Coordinator & README
last_updated: "2026-03-18T09:30:27.214Z"
last_activity: 2026-03-18 -- Completed 08-02 Dynamic Agent Coordinator & README
progress:
  total_phases: 8
  completed_phases: 8
  total_plans: 19
  completed_plans: 19
  percent: 100
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-16)

**Core value:** Predict the opponent's most likely questions by mapping the intersection between their research expertise and the candidate's thesis
**Current focus:** All phases complete

## Current Position

Phase: 8 of 8 (Dynamic Agents) -- COMPLETE
Plan: 2 of 2 in current phase (all complete)
Status: All 8 phases and 19 plans complete
Last activity: 2026-03-18 -- Completed 08-02 Dynamic Agent Coordinator & README

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: -
- Trend: -

*Updated after each plan completion*
| Phase 01 P01 | 3min | 2 tasks | 11 files |
| Phase 01 P02 | 3min | 2 tasks | 12 files |
| Phase 01 P03 | 2min | 2 tasks | 2 files |
| Phase 02 P01 | 4min | 2 tasks | 7 files |
| Phase 02 P02 | 8min | 2 tasks | 12 files |
| Phase 02 P03 | 15min | 2 tasks | 7 files |
| Phase 03 P01 | 4min | 2 tasks | 5 files |
| Phase 03 P02 | 4min | 2 tasks | 6 files |
| Phase 03 P03 | 3min | 2 tasks | 3 files |
| Phase 04 P01 | 5min | 2 tasks | 9 files |
| Phase 04 P02 | 4min | 2 tasks | 5 files |
| Phase 05 P01 | 3min | 2 tasks | 5 files |
| Phase 05 P02 | 20min | 2 tasks | 2 files |
| Phase 06 P01 | 2min | 1 tasks | 3 files |
| Phase 06 P02 | 3min | 2 tasks | 3 files |
| Phase 08 P01 | 5min | 2 tasks | 12 files |
| Phase 08 P02 | 2min | 2 tasks | 2 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Roadmap: 8 phases derived from 48 v1 requirements at fine granularity (revised from 9)
- Roadmap: Phases 2 (Thesis Parsing) and 3 (Opponent Research) are independent and can execute in parallel
- Roadmap revision: Documentation built incrementally with each phase instead of a separate Phase 9. DOCS-01/DOCS-03 in Phase 1, DOCS-04 in Phase 3, DOCS-02 in Phase 7. Every phase includes a documentation success criterion.
- [Phase 01]: Used zod safeParse for all validation to return structured errors without throwing
- [Phase 01]: loadConfig returns discriminated union for type-safe error handling
- [Phase 01]: Plugin skills in root skills/ dir for defence-prep: namespace; OpenCode copies in .claude/skills/ with hyphenated names
- [Phase 01]: Setup skill uses AskUserQuestion inline (no context:fork) for conversational guided setup flow
- [Phase 01]: README documents both Claude Code (--plugin-dir) and OpenCode (hyphenated commands) usage patterns
- [Phase 01]: Example config uses commented-out optional fields to show all possibilities without cluttering required setup
- [Phase 02]: JSON is canonical data source for agents (thesis.json); markdown section files for human review
- [Phase 02]: Section chunker merges sections <100 words into following sibling at same depth/parent
- [Phase 02]: Format detection: config format overrides file extension; v2 guidance for LaTeX/Word
- [Phase 02]: Pipeline orchestration: config -> detect -> parse -> chunk -> write -> status update
- [Phase 02]: Section filename convention: padded number prefix with title slug (02-01-literature-review.md)
- [Phase 03]: Jaccard word-token similarity at 0.85 threshold for fuzzy title matching
- [Phase 03]: Two-stage dedup: DOI exact match first, then fuzzy title+author+year for non-DOI pubs
- [Phase 03]: Three-stage citation detection: DOI, PMID, then fuzzy match against raw reference strings
- [Phase 03]: ORCID v3.0 public API via direct fetch (no auth, no MCP needed)
- [Phase 03]: Profile writer follows Phase 2 dual-output pattern: JSON canonical + markdown for humans
- [Phase 03]: Barrel exports provide single import point for entire opponent module
- [Phase 03]: MCP env vars use ${VAR} syntax for shell environment variable passthrough in .mcp.json
- [Phase 03]: Subagent discovers MCP tools at runtime and adapts to what is available (graceful degradation)
- [Phase 04]: Overlap analysis uses matrix structure (ThemeChapterIntersection[]) instead of findings list
- [Phase 04]: Status.json update in writer is non-fatal: writer succeeds even if status file is missing
- [Phase 04]: Writer accepts formatMarkdown as callback parameter for flexibility and testability
- [Phase 04]: Analysis agents follow opponent-researcher.md prompt structure for ecosystem consistency
- [Phase 04]: Literature agent transforms Phase 3 uncitedRelevantPapers first, then discovers new gaps
- [Phase 04]: Overlap agent mandates "none" ratings in matrix to ensure meaningful discrimination
- [Phase 05]: Writer accepts formatQuestionsMarkdown and formatResponsesMarkdown as callback parameters for testability
- [Phase 05]: Questions grouped by likelihood (very_likely first) for prioritized preparation
- [Phase 05]: Footer note in questions markdown references suggested-responses.md for spoiler-free flow
- [Phase 05]: Agent prompt follows methodology-analyst.md structure for ecosystem consistency (frontmatter, input, process, output, quality, errors, constraints, module reference)
- [Phase 05]: Prioritization rubric uses three-level likelihood (very_likely, likely, possible) derived from overlap strength and finding severity
- [Phase 05]: Agent reads thesis metadata only (not full content) to manage context window, since analysis findings already reference specific sections
- [Phase 06]: File existence is the sole source of truth for stage completion -- status.json is not read by the pipeline status module (belt-and-suspenders)
- [Phase 06]: Pipeline stages ordered in dependency order: thesis_parsing -> opponent_research -> analysis -> question_prediction for nextStage computation
- [Phase 06]: Claude Code uses context:fork for sub-agent dispatch; OpenCode runs agents inline since it lacks fork capability
- [Phase 06]: Orchestrator re-runs status checker after each stage to verify success before proceeding (ground truth from file existence)
- [Phase 06]: Analysis agents run serially to avoid context issues despite being logically independent
- [Phase 08]: DynamicFindingSchema extends BaseFindingSchema with type literal 'dynamic' for type-safe discrimination
- [Phase 08]: DynamicAnalysisMetadataSchema extends AnalysisMetadataSchema with analysisType literal 'dynamic' for schema compatibility
- [Phase 08]: Template placeholders use global regex replacement to handle multiple occurrences of same placeholder
- [Phase 08]: Writer uses DYNAMIC_DIR constant 'analysis/dynamic' for consistent output path construction
- [Phase 08]: Coordinator follows same prompt structure as existing agents (frontmatter, steps, error handling, constraints, module reference)
- [Phase 08]: Generated agents dispatched serially via context:fork to avoid context issues, matching prepare skill pattern
- [Phase 08]: Dynamic Agents README section placed between Running the Preparation Pipeline and Mock Defence

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-03-18T09:30:27.212Z
Stopped at: Completed 08-02-PLAN.md Dynamic Agent Coordinator & README
Resume file: None
