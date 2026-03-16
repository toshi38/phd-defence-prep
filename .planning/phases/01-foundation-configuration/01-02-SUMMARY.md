---
phase: 01-foundation-configuration
plan: 02
subsystem: ui
tags: [claude-code-plugin, skills, slash-commands, opencode, compatibility]

# Dependency graph
requires:
  - phase: 01-foundation-configuration/01
    provides: "Config schema (src/config/schema.ts), loader, defaults with createDefenceDirectories"
provides:
  - "Plugin manifest enabling defence-prep: namespace (.claude-plugin/plugin.json)"
  - "5 slash command skills (setup, status, validate, prepare, mock-defence)"
  - "5 OpenCode-compatible skill copies in .claude/skills/"
  - "Project-level CLAUDE.md with agent instructions"
affects: [02-thesis-parsing, 03-opponent-research, 06-orchestration-pipeline, 07-mock-defence]

# Tech tracking
tech-stack:
  added: []
  patterns: [plugin-namespaced-skills, opencode-hyphenated-fallback, inline-interactive-skills]

key-files:
  created:
    - .claude-plugin/plugin.json
    - CLAUDE.md
    - skills/setup/SKILL.md
    - skills/status/SKILL.md
    - skills/validate/SKILL.md
    - skills/prepare/SKILL.md
    - skills/mock-defence/SKILL.md
    - .claude/skills/defence-prep-setup/SKILL.md
    - .claude/skills/defence-prep-status/SKILL.md
    - .claude/skills/defence-prep-validate/SKILL.md
    - .claude/skills/defence-prep-prepare/SKILL.md
    - .claude/skills/defence-prep-mock-defence/SKILL.md
  modified: []

key-decisions:
  - "Plugin skills in root skills/ dir for defence-prep: namespace; OpenCode copies in .claude/skills/ with hyphenated names"
  - "Setup skill uses AskUserQuestion for structured prompts, runs inline (no context:fork) for conversational flow"
  - "OpenCode skills reference hyphenated command names in their next-step suggestions for consistency"

patterns-established:
  - "Plugin namespace pattern: .claude-plugin/plugin.json + skills/{name}/SKILL.md = /defence-prep:{name}"
  - "OpenCode fallback pattern: .claude/skills/defence-prep-{name}/SKILL.md for cross-runtime compatibility"
  - "Stub skill pattern: frontmatter + Coming soon message + redirect to existing commands"

requirements-completed: [CONF-05, CONF-06, COMP-01, COMP-02, COMP-03]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 1 Plan 2: Plugin Structure & Slash Commands Summary

**Claude Code plugin with 5 slash commands (setup, status, validate, prepare, mock-defence), OpenCode-compatible copies, and project CLAUDE.md**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T13:00:51Z
- **Completed:** 2026-03-16T13:04:50Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments

- Plugin manifest enables defence-prep: namespace for all 5 slash commands in Claude Code
- Setup skill has complete 6-step guided flow with AskUserQuestion for interactive config creation
- Status and validate skills reference .defence/ structure and config schema for reporting and deep validation
- OpenCode users can discover all 5 skills via hyphenated names (defence-prep-setup, etc.)
- Project CLAUDE.md provides agent-readable instructions referencing schema, loader, and defaults

## Task Commits

Each task was committed atomically:

1. **Task 1: Create plugin manifest, CLAUDE.md, and all 5 plugin skills** - `f6d2b6b` (feat)
2. **Task 2: Create OpenCode compatibility skills** - `11a3e77` (feat)

## Files Created/Modified

- `.claude-plugin/plugin.json` - Plugin manifest enabling defence-prep: namespace
- `CLAUDE.md` - Project-level instructions for all agents and users
- `skills/setup/SKILL.md` - Guided setup skill with 6-step flow and AskUserQuestion
- `skills/status/SKILL.md` - Status reporting skill checking config, thesis, pipeline state
- `skills/validate/SKILL.md` - Deep 4-level validation skill (schema, files, MCP, completeness)
- `skills/prepare/SKILL.md` - Stub for future preparation pipeline
- `skills/mock-defence/SKILL.md` - Stub for future mock defence sessions
- `.claude/skills/defence-prep-setup/SKILL.md` - OpenCode copy of setup skill
- `.claude/skills/defence-prep-status/SKILL.md` - OpenCode copy of status skill
- `.claude/skills/defence-prep-validate/SKILL.md` - OpenCode copy of validate skill
- `.claude/skills/defence-prep-prepare/SKILL.md` - OpenCode copy of prepare skill
- `.claude/skills/defence-prep-mock-defence/SKILL.md` - OpenCode copy of mock-defence skill

## Decisions Made

- Plugin skills live in root `skills/` directory (not `.claude/skills/`) so Claude Code plugin system injects the `defence-prep:` namespace automatically
- OpenCode copies use hyphenated names and reference hyphenated command names in their next-step suggestions, ensuring a consistent UX for OpenCode users
- Setup skill runs inline (no `context: fork`) to support natural conversational flow with AskUserQuestion

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All 5 slash commands registered and discoverable in both Claude Code and OpenCode
- Setup skill ready to create defence-config.yaml and .defence/ directory
- Status and validate skills ready to report on config created by Plan 01
- Plugin structure complete; Plan 03 (README) can reference all commands
- Prepare and mock-defence stubs ready to be replaced in Phases 6 and 7

## Self-Check: PASSED

All 12 created files verified present. Both task commits (f6d2b6b, 11a3e77) verified in git log.

---
*Phase: 01-foundation-configuration*
*Completed: 2026-03-16*
