# PhD Defence Prep

## What This Project Is

A Claude Code plugin that helps PhD candidates prepare for thesis defences. It uses sub-agents to research opponents, analyze theses, predict questions, and run mock defences. The system maps the intersection between opponent research expertise and thesis content to predict the most likely examination questions.

## How to Use

Users run Claude Code with `claude --plugin-dir .` (or simply `claude` if the project root is the working directory and auto-discovery is enabled). Available commands:

- `/defence-prep:setup` -- Guided setup for creating or updating configuration
- `/defence-prep:status` -- Show current preparation status and pipeline progress
- `/defence-prep:validate` -- Deep configuration validation with fix suggestions
- `/defence-prep:prepare` -- Run the full preparation pipeline (coming soon)
- `/defence-prep:mock-defence` -- Start an interactive mock defence session (coming soon)

For OpenCode users, commands use hyphens instead of colons: `/defence-prep-setup`, `/defence-prep-status`, `/defence-prep-validate`, `/defence-prep-prepare`, `/defence-prep-mock-defence`.

## Configuration

Config lives at `defence-config.yaml` in the project root. It can be created by running `/defence-prep:setup` or manually.

The schema is defined in `src/config/schema.ts` and validated with zod.

Required fields:
- `thesis.path` -- path to your thesis file
- At least one opponent with `name` and `role: primary`

All other fields (institution, ORCID, links, API keys) are optional but improve results.

## Output Directory

All output goes to `.defence/` which is gitignored by default.

Subdirectories:
- `thesis/` -- parsed thesis content and analysis
- `opponent/` -- opponent research profiles
- `analysis/` -- methodology, literature, logic, and overlap analyses
- `mock-sessions/` -- recorded mock defence sessions

Pipeline state is tracked in `.defence/status.json`.

## For Agents

When reading config, use the zod schema in `src/config/schema.ts` for validation. Key paths:

- Config path: `defence-config.yaml`
- Status path: `.defence/status.json`
- Schema: `src/config/schema.ts` exports `DefenceConfigSchema`, `OpponentSchema`, `ThesisSchema`
- Loader: `src/config/loader.ts` exports `loadConfig()` and `validateConfig()`
- Defaults: `src/config/defaults.ts` exports `DEFAULT_CONFIG_PATH`, `DEFENCE_DIR`, `DEFENCE_DIRS`, `DEFAULT_STATUS`, `createDefenceDirectories()`

Always validate config before processing. Use `loadConfig()` which returns a discriminated union -- check the `success` field before accessing `data`.
