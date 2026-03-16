# Phase 1: Foundation & Configuration - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Project structure, config system with guided setup, compatibility scaffolding for Claude Code and Open Code, slash command registration, `.defence/` output directory bootstrap, and initial documentation (README with setup instructions and example configs). No thesis parsing, opponent research, or analysis — those are later phases.

</domain>

<decisions>
## Implementation Decisions

### Config file design
- Config file lives at project root: `defence-config.yaml`
- Supports multiple opponents with a `role: primary` flag — primary opponent gets deeper research, others get lighter treatment
- Minimal required fields: opponent name + thesis path. Everything else (institution, ORCID, links, API keys) is optional
- Validation runs inline whenever any slash command reads config, AND there's a dedicated `/defence-prep:validate` for explicit deep checking
- All slash commands use the `defence-prep` namespace prefix (e.g., `/defence-prep:setup`, `/defence-prep:prepare`)

### Guided setup flow
- Hybrid interaction style: AskUserQuestion prompts for structured choices, conversational free text for open-ended fields
- Setup detects existing config and offers to update specific fields rather than starting fresh
- MCP server configuration (e.g., PubMed API key) included as optional step at the end of setup
- Multiple opponents: asks for primary opponent first, then loops "Any additional committee members?" until user says no
- If thesis file path doesn't exist, warn but allow — user might add it later
- Shows full generated YAML summary at the end and asks for confirmation before writing

### Slash command stubs
- Phase 1 creates all slash commands: `/defence-prep:setup`, `/defence-prep:status`, `/defence-prep:validate`, `/defence-prep:prepare`, `/defence-prep:mock-defence`
- Commands not yet functional (`/defence-prep:prepare`, `/defence-prep:mock-defence`) show a simple "Coming soon" message
- `/defence-prep:status` shows config status: whether config exists, whether it's valid, what fields are populated, pipeline state
- `/defence-prep:validate` runs full schema check, file existence checks, MCP server reachability, and gives field-level error messages with fix suggestions
- `/defence-prep:status` includes light implicit validation; `/defence-prep:validate` is the thorough version

### Output directory bootstrap
- `.defence/` directory created during `/defence-prep:setup` along with the config file
- Full skeleton created upfront: `thesis/`, `opponent/`, `analysis/`, `mock-sessions/`, `status.json`
- `.defence/` gitignored by default, with documentation on how to opt out if users want to track output
- `status.json` initialized with all pipeline stages set to pending/false — orchestrator reads this to determine what to run

### Claude's Discretion
- Exact YAML schema field names and nesting structure
- Config file inline comments and documentation
- Error message wording and formatting
- status.json detailed schema beyond the agreed top-level fields
- README structure and prose style

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Architecture & patterns
- `.planning/research/ARCHITECTURE.md` — Subagent pattern, file-based communication, orchestrator state machine, skill structure, MCP extensibility, `.defence/` directory layout
- `.planning/research/STACK.md` — Technology choices: MCP SDK, js-yaml, zod for validation, TypeScript for MCP servers, skill/agent file conventions

### Requirements
- `.planning/REQUIREMENTS.md` — CONF-01 through CONF-06 (config), COMP-01 through COMP-03 (compatibility), DOCS-01 and DOCS-03 (documentation)

### Project context
- `.planning/PROJECT.md` — Core value, constraints (privacy, extensibility, runtime compatibility), key decisions (MCP architecture, structured config with guided fallback)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- No existing source code — greenfield project. Phase 1 creates the foundational structure.

### Established Patterns
- Research documents define the architecture: subagents via `.claude/agents/`, skills via `.claude/skills/`, MCP servers via `.mcp.json`
- YAML config validated with zod schemas
- File-based inter-agent communication via `.defence/` directory

### Integration Points
- `defence-config.yaml` at project root — read by all downstream agents and slash commands
- `.defence/status.json` — read/written by orchestrator (Phase 6) and reported by `/defence-prep:status`
- `.claude/skills/defence-prep:*/SKILL.md` — slash command entry points for all user interactions
- `.mcp.json` — MCP server configuration, optionally set up during guided setup

</code_context>

<specifics>
## Specific Ideas

- Namespace all commands under `defence-prep:` prefix for clear ownership
- Primary opponent gets deeper research; secondary opponents get lighter treatment — this distinction is captured in the config via `role: primary` vs `role: secondary`
- Setup should feel guided but not patronizing — hybrid of structured prompts and conversational input

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-configuration*
*Context gathered: 2026-03-16*
