---
phase: 05-question-prediction
plan: 02
subsystem: questions
tags: [subagent, question-prediction, prompt-engineering, documentation]

# Dependency graph
requires:
  - phase: 05-question-prediction
    provides: PredictedQuestion and SuggestedResponse types, dual-document writer, barrel exports
  - phase: 04-thesis-analysis
    provides: Analysis agent prompt pattern (methodology-analyst.md structure), upstream finding types
  - phase: 03-opponent-research
    provides: Opponent profile structure, opponent-researcher.md subagent pattern
provides:
  - Question predictor subagent prompt reading all upstream data and producing prioritized, traceable questions
  - README documentation for question prediction system with output files, prerequisites, and usage guidance
affects: [06-orchestration, 07-mock-defence]

# Tech tracking
tech-stack:
  added: []
  patterns: [synthesis agent reading multiple upstream JSON files, prioritization rubric with three likelihood levels, spoiler-free two-document preparation flow]

key-files:
  created:
    - .claude/agents/question-predictor.md
  modified:
    - README.md

key-decisions:
  - "Agent prompt follows methodology-analyst.md structure for ecosystem consistency (frontmatter, input, process, output, quality, errors, constraints, module reference)"
  - "Prioritization rubric uses three-level likelihood (very_likely, likely, possible) derived from overlap strength and finding severity"
  - "Agent reads thesis metadata only (not full content) to manage context window, since analysis findings already reference specific sections"

patterns-established:
  - "Synthesis agent pattern: single agent reads all upstream JSON outputs to produce cross-cutting analysis (unlike Phase 4 where agents worked independently)"
  - "Mandatory traceability: every predicted question must link back to source findings or opponent publications"

requirements-completed: [QUES-01, QUES-02, QUES-03, QUES-04, QUES-05]

# Metrics
duration: 20min
completed: 2026-03-17
---

# Phase 5 Plan 02: Question Predictor Agent and README Summary

**Question predictor subagent prompt synthesizing all upstream analysis data into prioritized, opponent-specific defence questions with traceability links, preparation guidance, and separate suggested responses**

## Performance

- **Duration:** 20 min
- **Started:** 2026-03-17T07:06:18Z
- **Completed:** 2026-03-17T07:27:40Z
- **Tasks:** 2
- **Files created/modified:** 2

## Accomplishments
- Question predictor subagent prompt (196 lines) following established agent pattern with full synthesis process, prioritization rubric, quality standards with good/bad examples, error handling, and module reference
- README updated with Question Prediction documentation section including agent table, output file paths, prerequisites, and spoiler-free usage guidance
- Availability note updated from "Steps 1-3 available, Step 4 coming" to "Steps 1-4 available, Step 5 coming"

## Task Commits

Each task was committed atomically:

1. **Task 1: Question predictor subagent prompt** - `a7b10bb` (feat)
2. **Task 2: README question prediction documentation** - `b696270` (docs)

## Files Created/Modified
- `.claude/agents/question-predictor.md` - Subagent prompt for synthesizing predicted questions from all upstream analysis data (thesis, opponent profile, 4 analyses)
- `README.md` - Added Question Prediction section and updated availability note

## Decisions Made
- Agent prompt follows methodology-analyst.md structure for ecosystem consistency across all six subagents
- Prioritization rubric uses overlap strength + finding severity to assign three likelihood levels
- Agent reads thesis metadata only (not full section content) to manage context window pressure

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All Phase 5 artifacts complete: types, writer, tests, subagent prompt, and README documentation
- Question predictor agent ready for orchestration pipeline (Phase 6) to invoke
- All five question prediction requirements (QUES-01 through QUES-05) satisfied

## Self-Check: PASSED

- All 2 files verified on disk (.claude/agents/question-predictor.md, README.md)
- Both task commits (a7b10bb, b696270) verified in git log

---
*Phase: 05-question-prediction*
*Completed: 2026-03-17*
