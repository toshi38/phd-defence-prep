# Phase 1: Foundation & Configuration - Research

**Researched:** 2026-03-16
**Domain:** Claude Code/OpenCode project scaffolding, YAML config with validation, slash commands as skills, output directory bootstrapping, cross-runtime compatibility
**Confidence:** HIGH

## Summary

Phase 1 is a greenfield scaffolding phase: there is no existing code, so all files are created from scratch. The core deliverables are a YAML configuration system validated by zod, five slash commands implemented as Claude Code skills, a `.defence/` output directory with status tracking, and a README with setup instructions. The project is a "meta-repository" -- it ships markdown agent definitions, skill files, and MCP configs rather than a traditional application.

A critical finding from research: the CONTEXT.md specifies `defence-prep:` namespaced slash commands (e.g., `/defence-prep:setup`), but **colon-namespaced skills are a plugin-only feature** in Claude Code. Standard project skills (`.claude/skills/`) only support lowercase letters, numbers, and hyphens in names. The project must either be structured as a Claude Code plugin (with `.claude-plugin/plugin.json`) or use hyphenated names (e.g., `/defence-prep-setup`). Given that this is a standalone project users clone and run (not a plugin they install from a marketplace), the recommended approach is to use a plugin structure so the `defence-prep:` namespace works as the user decided, while remaining a self-contained repo.

The configuration system uses `js-yaml` for YAML parsing/serialization and `zod` for schema validation with human-friendly error messages. Both are stable, well-documented libraries. The guided setup uses Claude Code's `AskUserQuestion` tool for structured choices and conversational prompts for open-ended input, running as an inline skill (not forked) so it can interact with the user.

**Primary recommendation:** Structure the project as a Claude Code plugin to enable `defence-prep:` namespaced slash commands. Use `js-yaml` + `zod` for config validation. Keep all skills inline (no `context: fork`) so they can use `AskUserQuestion` for interactive flows.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Config file lives at project root: `defence-config.yaml`
- Supports multiple opponents with a `role: primary` flag -- primary opponent gets deeper research, others get lighter treatment
- Minimal required fields: opponent name + thesis path. Everything else (institution, ORCID, links, API keys) is optional
- Validation runs inline whenever any slash command reads config, AND there's a dedicated `/defence-prep:validate` for explicit deep checking
- All slash commands use the `defence-prep` namespace prefix (e.g., `/defence-prep:setup`, `/defence-prep:prepare`)
- Hybrid interaction style for guided setup: AskUserQuestion prompts for structured choices, conversational free text for open-ended fields
- Setup detects existing config and offers to update specific fields rather than starting fresh
- MCP server configuration (e.g., PubMed API key) included as optional step at the end of setup
- Multiple opponents: asks for primary opponent first, then loops "Any additional committee members?" until user says no
- If thesis file path doesn't exist, warn but allow -- user might add it later
- Shows full generated YAML summary at the end and asks for confirmation before writing
- Phase 1 creates all slash commands: `/defence-prep:setup`, `/defence-prep:status`, `/defence-prep:validate`, `/defence-prep:prepare`, `/defence-prep:mock-defence`
- Commands not yet functional (`/defence-prep:prepare`, `/defence-prep:mock-defence`) show a simple "Coming soon" message
- `/defence-prep:status` shows config status: whether config exists, whether it's valid, what fields are populated, pipeline state
- `/defence-prep:validate` runs full schema check, file existence checks, MCP server reachability, and gives field-level error messages with fix suggestions
- `/defence-prep:status` includes light implicit validation; `/defence-prep:validate` is the thorough version
- `.defence/` directory created during `/defence-prep:setup` along with the config file
- Full skeleton created upfront: `thesis/`, `opponent/`, `analysis/`, `mock-sessions/`, `status.json`
- `.defence/` gitignored by default, with documentation on how to opt out if users want to track output
- `status.json` initialized with all pipeline stages set to pending/false -- orchestrator reads this to determine what to run

### Claude's Discretion
- Exact YAML schema field names and nesting structure
- Config file inline comments and documentation
- Error message wording and formatting
- status.json detailed schema beyond the agreed top-level fields
- README structure and prose style

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CONF-01 | User can define opponent details (name, institution, ORCID, known links) via structured YAML config | Zod schema validation pattern, js-yaml parsing, YAML schema design section |
| CONF-02 | User can specify thesis file path and format in config | YAML schema design with optional file existence validation |
| CONF-03 | User can optionally provide PubMed API credentials in config | YAML optional fields pattern, MCP server env config via .mcp.json |
| CONF-04 | Config schema is validated with clear error messages for invalid entries | Zod safeParse + z.treeifyError() for human-friendly error formatting |
| CONF-05 | Guided setup agent walks non-technical users through config creation via conversational Q&A | AskUserQuestion tool for structured prompts, inline skill (no context:fork) |
| CONF-06 | System creates and manages `.defence/` output directory structure | Directory creation via Bash/Write tools, status.json initialization |
| COMP-01 | System works in Claude Code CLI environment | Claude Code skills in plugin structure, .claude-plugin/plugin.json |
| COMP-02 | System works in Open Code CLI environment | OpenCode reads .claude/skills/ but does NOT support .claude-plugin/; see compatibility section |
| COMP-03 | All user interactions are via skills/slash commands | Plugin skill pattern with defence-prep: namespace (Claude Code); fallback for OpenCode |
| DOCS-01 | README includes clear step-by-step setup instructions for new users | README patterns section, structured walkthrough for first-time users |
| DOCS-03 | README includes example config files with inline comments | Annotated YAML example with all fields documented inline |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| js-yaml | ^4.1 | YAML parsing and serialization | 24K+ dependents, YAML 1.2 compliant, fast. Required for reading/writing defence-config.yaml. |
| zod | ^3.24 | Schema validation with TypeScript type inference | Already required by MCP SDK. Provides safeParse for graceful error handling and z.infer for type generation. |
| TypeScript | ^5.7 | Type safety for any validation/utility scripts | MCP SDK is TypeScript-first. Enables z.infer type inference from zod schemas. |
| Node.js | >=20.16 | Runtime for any TypeScript utilities | Required by MCP SDK and pdf-parse (future phases). LTS 22.x recommended. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/js-yaml | ^4.0 | TypeScript types for js-yaml | Always, when using js-yaml in TypeScript files |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| js-yaml | yaml (eemeli) | More YAML 1.2 compliant but heavier API. js-yaml is simpler and sufficient for this use case. |
| zod | ajv + JSON Schema | JSON Schema is more portable but lacks TypeScript type inference and has worse error messages for human-facing validation. |

**Installation:**
```bash
npm install js-yaml zod
npm install -D @types/js-yaml typescript @types/node
```

## Architecture Patterns

### Recommended Project Structure

```
phd-defence-prep/
  .claude-plugin/
    plugin.json              # Plugin manifest (enables defence-prep: namespace)
  skills/                    # Plugin skills directory (NOT .claude/skills/)
    setup/
      SKILL.md               # /defence-prep:setup - guided configuration
    status/
      SKILL.md               # /defence-prep:status - shows pipeline progress
    validate/
      SKILL.md               # /defence-prep:validate - deep config validation
    prepare/
      SKILL.md               # /defence-prep:prepare - "Coming soon" stub
    mock-defence/
      SKILL.md               # /defence-prep:mock-defence - "Coming soon" stub
  agents/                    # Plugin agents directory
    guided-setup.md          # Agent definition for setup workflow (future)
  .mcp.json                  # MCP server configuration (PubMed, arXiv, etc.)
  CLAUDE.md                  # Project-level instructions for all agents
  defence-config.yaml        # User configuration (created by /defence-prep:setup)
  .defence/                  # Output directory (created by /defence-prep:setup)
    thesis/
    opponent/
    analysis/
    mock-sessions/
    status.json
  .gitignore                 # Includes .defence/ by default
  README.md                  # Setup instructions and documentation
  package.json               # Dependencies (js-yaml, zod, typescript)
  tsconfig.json              # TypeScript configuration
  src/
    config/
      schema.ts              # Zod schema for defence-config.yaml
      loader.ts              # YAML loading + validation logic
      defaults.ts            # Default status.json and directory structure
```

### Pattern 1: Plugin Structure for Namespaced Skills

**What:** Structure the project as a Claude Code plugin so all skills get the `defence-prep:` namespace prefix automatically.

**When to use:** This is the required pattern given the locked decision that all commands use the `defence-prep:` prefix.

**How it works:** Claude Code plugins use a `.claude-plugin/plugin.json` manifest. Skills in the plugin's `skills/` directory (at the project root, NOT inside `.claude-plugin/`) are automatically namespaced with the plugin name.

**Plugin manifest:**
```json
// .claude-plugin/plugin.json
{
  "name": "defence-prep",
  "description": "PhD defence preparation system - predict opponent questions by mapping research expertise against thesis content",
  "version": "0.1.0",
  "author": {
    "name": "PhD Defence Prep"
  }
}
```

**Important:** When a user clones this repo, they run Claude Code with `--plugin-dir .` to load the plugin from the current directory. This must be documented prominently in the README.

**Confidence:** HIGH -- Plugin namespacing is a documented, stable feature of Claude Code. The `--plugin-dir` flag is the standard way to load local plugins.

### Pattern 2: Inline Skills for Interactive Flows

**What:** Skills that need user interaction (like `/defence-prep:setup`) run inline in the main conversation, NOT with `context: fork`.

**When to use:** Any skill that uses `AskUserQuestion` to prompt the user for input.

**Why:** Skills with `context: fork` run in a separate subagent context. The `AskUserQuestion` tool works in foreground subagents (questions pass through to the user), but inline skills provide a more natural conversational experience for the guided setup flow. The setup skill needs to gather multiple pieces of information through back-and-forth interaction, which works best inline.

**Example setup skill:**
```yaml
---
name: setup
description: Guided setup for PhD defence preparation - walks through config creation
disable-model-invocation: true
allowed-tools: Read, Write, Bash, AskUserQuestion, Glob
---
```

**Confidence:** HIGH -- `AskUserQuestion` is a documented tool that works in both inline and foreground subagent contexts.

### Pattern 3: YAML Config with Zod Validation

**What:** Parse YAML with js-yaml, validate with zod schema, return human-friendly errors.

**When to use:** Every time config is read by any slash command.

**Example schema:**
```typescript
// src/config/schema.ts
import { z } from "zod";

const OpponentSchema = z.object({
  name: z.string().min(1, "Opponent name is required"),
  role: z.enum(["primary", "secondary"]).default("secondary"),
  institution: z.string().optional(),
  orcid: z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/, "Invalid ORCID format").optional(),
  links: z.array(z.string().url("Invalid URL format")).optional(),
  known_papers: z.array(z.string()).optional(),
});

const ThesisSchema = z.object({
  path: z.string().min(1, "Thesis file path is required"),
  format: z.enum(["pdf", "markdown", "latex", "docx"]).optional(),
  title: z.string().optional(),
  field: z.string().optional(),
});

const ApiKeysSchema = z.object({
  ncbi_api_key: z.string().optional(),
  semantic_scholar_api_key: z.string().optional(),
}).optional();

export const DefenceConfigSchema = z.object({
  thesis: ThesisSchema,
  opponents: z.array(OpponentSchema)
    .min(1, "At least one opponent is required")
    .refine(
      (opponents) => opponents.filter(o => o.role === "primary").length >= 1,
      "At least one opponent must have role: primary"
    ),
  api_keys: ApiKeysSchema,
});

export type DefenceConfig = z.infer<typeof DefenceConfigSchema>;
```

**Example loader:**
```typescript
// src/config/loader.ts
import * as yaml from "js-yaml";
import { readFileSync, existsSync } from "fs";
import { DefenceConfigSchema } from "./schema";

export function loadConfig(configPath: string) {
  if (!existsSync(configPath)) {
    return { success: false as const, error: `Config file not found: ${configPath}` };
  }

  const raw = readFileSync(configPath, "utf-8");
  const parsed = yaml.load(raw);
  const result = DefenceConfigSchema.safeParse(parsed);

  if (!result.success) {
    const formatted = result.error.issues.map(issue => {
      const path = issue.path.join(".");
      return `  - ${path}: ${issue.message}`;
    }).join("\n");
    return { success: false as const, error: `Config validation failed:\n${formatted}` };
  }

  return { success: true as const, data: result.data };
}
```

**Confidence:** HIGH -- Both js-yaml and zod are stable, well-documented libraries with straightforward APIs.

### Pattern 4: Status JSON for Pipeline State

**What:** A JSON file in `.defence/status.json` tracks pipeline state. Initialized with all stages pending.

**When to use:** Created during setup, read by `/defence-prep:status`, updated by pipeline stages in later phases.

**Example initial status.json:**
```json
{
  "version": "1.0",
  "created": "2026-03-16T10:00:00Z",
  "last_updated": "2026-03-16T10:00:00Z",
  "config_valid": false,
  "thesis_parsed": false,
  "opponents": {},
  "analyses": {
    "methodology": "pending",
    "literature": "pending",
    "logic": "pending",
    "overlap": "pending"
  },
  "questions_generated": false,
  "mock_sessions": []
}
```

**Confidence:** HIGH -- Simple JSON file read/write, no library dependencies.

### Pattern 5: Stub Skills with "Coming Soon" Messages

**What:** Skills for `/defence-prep:prepare` and `/defence-prep:mock-defence` exist in Phase 1 but only display informational messages about what they will do and what phase implements them.

**When to use:** Skills that are registered for discoverability but not yet functional.

**Example stub skill:**
```yaml
---
name: prepare
description: Run the full PhD defence preparation pipeline
disable-model-invocation: true
---

This command will run the full PhD defence preparation pipeline. It is not yet
implemented and will be available after Phase 6 (Orchestration Pipeline).

Current status: Coming soon.

To check what is already configured, use /defence-prep:status.
To set up your configuration, use /defence-prep:setup.
```

**Confidence:** HIGH -- Simple markdown content, no code needed.

### Anti-Patterns to Avoid

- **Using `context: fork` for the setup skill:** The setup skill needs `AskUserQuestion` for interactive prompts. While this technically works with foreground subagents, running inline provides a smoother conversational flow and avoids the overhead of spawning a subagent for an interactive workflow.

- **Storing API keys in defence-config.yaml directly:** API keys should be referenced in `.mcp.json` env fields (e.g., `${NCBI_API_KEY}`) pointing to environment variables. The config file can note that keys are configured, but the actual secrets should be in the user's environment, not in a YAML file that might be committed to git.

- **Building a custom MCP server for config validation in Phase 1:** The config validation logic can be pure TypeScript files that the skills reference via instructions. An MCP server is overkill for Phase 1; the skill prompts simply instruct Claude to read the config file, run the validation logic, and report results.

- **Hardcoding paths in skill files:** Use relative paths from project root. Skills should reference `defence-config.yaml` (project root) and `.defence/` (project root) without absolute paths.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YAML parsing | Custom YAML parser | js-yaml | YAML spec is complex; edge cases in quoting, multiline strings, anchors |
| Schema validation | Custom validation functions | zod | Type inference, human-readable errors, composable schemas, already needed by MCP SDK |
| Error formatting | Custom error message builder | zod's issue formatting + custom wrapper | Zod provides path tracking, error codes, and message customization out of the box |
| ORCID validation | Custom regex | zod .regex() with standard ORCID pattern | ORCID has a well-defined format (XXXX-XXXX-XXXX-XXXX with check digit) |
| URL validation | Custom URL parser | zod .url() | URL validation has many edge cases; zod uses the URL constructor internally |
| Directory creation | Recursive mkdir logic | Node.js fs.mkdirSync with { recursive: true } | Built-in, handles nested directory creation including parent directories |

**Key insight:** Phase 1 has minimal custom logic. Most of the work is defining markdown skill files and YAML schemas. The TypeScript code is thin -- just the zod schema definition and a small loader function.

## Common Pitfalls

### Pitfall 1: Colon in Skill Names Without Plugin Structure
**What goes wrong:** Creating skills with colons in directory names (e.g., `.claude/skills/defence-prep:setup/`) fails because colons are not allowed in skill names (lowercase letters, numbers, and hyphens only) and may not be valid in directory names on some filesystems.
**Why it happens:** The `defence-prep:` namespace pattern is a plugin feature, not a standard skill feature. The colon namespace is injected by the plugin system based on the plugin name in `plugin.json`.
**How to avoid:** Structure the project as a Claude Code plugin with `.claude-plugin/plugin.json`. Place skills in the plugin's `skills/` directory at the project root. The plugin system automatically prepends `defence-prep:` to each skill name.
**Warning signs:** Skills not appearing in `/help`, directory creation errors on Windows.

### Pitfall 2: OpenCode Compatibility Gap
**What goes wrong:** OpenCode does NOT support `.claude-plugin/` plugin structure. It reads skills from `.claude/skills/`, `.opencode/skills/`, and `.agents/skills/` -- but without plugin namespacing.
**Why it happens:** OpenCode and Claude Code share the Agent Skills standard for basic skills, but plugins are a Claude Code-specific feature.
**How to avoid:** Provide a fallback: in addition to the plugin `skills/` directory, create symlinks or duplicate skill files in `.claude/skills/` with hyphenated names (e.g., `defence-prep-setup`). Document in README that OpenCode users use `/defence-prep-setup` while Claude Code users use `/defence-prep:setup`. Alternatively, accept that OpenCode compatibility (COMP-02) means skills work but with different invocation names.
**Warning signs:** Skills not discoverable when using `opencode` CLI.

### Pitfall 3: Guided Setup Losing State on Long Conversations
**What goes wrong:** If the setup conversation is long (many opponents, detailed fields), context might compact and lose earlier answers.
**Why it happens:** Claude Code's auto-compaction triggers at ~95% context capacity. For a setup flow, this is unlikely but possible if the user provides very detailed information.
**How to avoid:** The setup skill should write intermediate state to a temp file (e.g., `.defence/.setup-draft.yaml`) as fields are collected, so if compaction occurs, the skill can re-read its progress. Show the full YAML summary before final write as the CONTEXT.md specifies.
**Warning signs:** Setup skill forgetting previously-entered fields.

### Pitfall 4: YAML Serialization Losing Comments
**What goes wrong:** `js-yaml.dump()` does not preserve or add comments. If the config file has inline comments and is re-serialized, comments are lost.
**Why it happens:** YAML comments are not part of the data model; they're stripped during parsing.
**How to avoid:** For the initial config generation (setup skill), build the YAML string manually with template literals that include comments, rather than using `js-yaml.dump()`. For validation (reading only), this is not an issue since comments are irrelevant to validation. Document this limitation.
**Warning signs:** User's carefully commented config losing all comments after running setup again.

### Pitfall 5: File Path Validation Being Too Strict
**What goes wrong:** Validating that the thesis file exists at config-write time blocks users who want to set up the config before adding their thesis file.
**Why it happens:** Overzealous validation -- checking file existence as a required validation step.
**How to avoid:** As specified in CONTEXT.md: warn if the thesis path doesn't exist, but allow the config to be saved. Make file existence a warning in `/defence-prep:validate`, not a blocking error. The `/defence-prep:status` command should show whether the thesis file is present.
**Warning signs:** Users unable to complete setup because their thesis PDF isn't in the repo yet.

### Pitfall 6: .gitignore Not Created Before .defence/ Directory
**What goes wrong:** If `.defence/` is created before `.gitignore` is updated, git may start tracking the output directory.
**Why it happens:** Race condition in setup flow -- directory created before gitignore rule added.
**How to avoid:** Update `.gitignore` FIRST (append `.defence/` if not already present), then create the `.defence/` directory. This is a simple sequencing issue but easy to get wrong.
**Warning signs:** `.defence/` files appearing in `git status`.

## Code Examples

Verified patterns from official sources:

### Annotated Config File (Template)
```yaml
# defence-config.yaml
# PhD Defence Preparation Configuration
# Created by /defence-prep:setup

# Your thesis information
thesis:
  path: ./thesis.pdf          # Path to your thesis file (PDF, markdown, LaTeX, or Word)
  # format: pdf               # Optional: auto-detected from extension
  # title: "My PhD Thesis"    # Optional: extracted from thesis if not provided
  # field: "Biomedical Science"  # Optional: helps tailor analysis

# Your defence opponents/examiners
opponents:
  - name: "Prof. Jane Smith"   # Required: opponent's full name
    role: primary              # primary = deep research, secondary = lighter treatment
    institution: "University of Oxford"  # Optional
    # orcid: "0000-0002-1234-5678"      # Optional: ORCID identifier
    # links:                             # Optional: known profile URLs
    #   - "https://scholar.google.com/..."
    #   - "https://www.university.edu/~jsmith"
    # known_papers:                      # Optional: specific papers to analyze
    #   - "DOI or title of known paper"

  # Add more opponents as needed:
  # - name: "Dr. John Doe"
  #   role: secondary

# Optional: API credentials for enhanced research
# api_keys:
#   ncbi_api_key: "your-key-here"            # For PubMed searches (recommended)
#   semantic_scholar_api_key: "your-key-here" # For broader academic search
```

### Plugin Manifest
```json
// .claude-plugin/plugin.json
{
  "name": "defence-prep",
  "description": "PhD defence preparation system - predict opponent questions",
  "version": "0.1.0"
}
```

### Setup Skill (Inline, Interactive)
```yaml
# skills/setup/SKILL.md
---
name: setup
description: Guided setup for PhD defence preparation. Walks you through creating or updating your defence-config.yaml file.
disable-model-invocation: true
allowed-tools: Read, Write, Bash, AskUserQuestion, Glob, Edit
argument-hint: "[--update]"
---

# PhD Defence Preparation Setup

You are a friendly setup assistant helping a PhD candidate configure their
defence preparation system. Be warm, encouraging, and clear.

## Before Starting

1. Check if `defence-config.yaml` already exists at the project root
2. If it exists AND $ARGUMENTS does not contain --update, ask the user:
   "I found an existing configuration. Would you like to update specific fields,
   or start fresh?"
3. If starting fresh or no config exists, proceed with full setup

## Setup Flow

### Step 1: Thesis Information
Ask the user for their thesis file path. Check if the file exists.
- If it exists: confirm and note the format
- If it doesn't exist: warn but allow them to continue
  ("No worries - you can add the file later and it will be picked up automatically")

### Step 2: Primary Opponent
Ask for the primary opponent's name (required).
Then ask for optional details one at a time:
- Institution
- ORCID (explain what this is if they seem unsure)
- Any profile URLs or known papers

### Step 3: Additional Opponents
Ask: "Are there any additional committee members or examiners?"
If yes, collect their details with role: secondary.
Loop until they say no more.

### Step 4: API Keys (Optional)
Explain: "You can optionally provide API keys for better research results.
These are not required - the system works without them, just with fewer sources."
- NCBI API key (for PubMed - explain how to get one at https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/)
- Semantic Scholar API key (explain it's free at https://www.semanticscholar.org/product/api)

### Step 5: Review and Confirm
Show the complete YAML that will be generated.
Ask: "Does this look correct? I can modify any field before saving."

### Step 6: Write Files
1. Update .gitignore to include `.defence/` if not already present
2. Write defence-config.yaml to project root
3. Create .defence/ directory with subdirectories: thesis/, opponent/, analysis/, mock-sessions/
4. Write .defence/status.json with initial pipeline state
5. Confirm success and suggest next steps
```

### Status Skill
```yaml
# skills/status/SKILL.md
---
name: status
description: Show PhD defence preparation status - config validity, pipeline progress, and what to do next
disable-model-invocation: true
allowed-tools: Read, Bash, Glob
---

# Defence Preparation Status

Check the current state of the PhD defence preparation system and report
a clear summary.

## Checks to Perform

1. **Config file**: Does defence-config.yaml exist? If yes, read it and perform
   light validation (is it valid YAML? does it have required fields?).
   Report which fields are populated and which are missing.

2. **Thesis file**: If a thesis path is configured, does the file exist?

3. **Output directory**: Does .defence/ exist? Which subdirectories are present?

4. **Pipeline state**: Read .defence/status.json if it exists. Report which
   pipeline stages are complete, in progress, or pending.

5. **MCP servers**: Check if .mcp.json exists and list configured servers.

## Output Format

Present a clear summary like:

```
Defence Preparation Status
==========================
Config:    [valid/invalid/missing] - defence-config.yaml
Thesis:    [found/not found/not configured] - path/to/thesis.pdf
Output:    [ready/not created] - .defence/
Pipeline:  [X/Y stages complete]

Opponents: 1 primary, 2 secondary
Next step: [what the user should do next]
```

If config is invalid, show specific issues and suggest running /defence-prep:validate
for detailed diagnostics.
```

### Validate Skill
```yaml
# skills/validate/SKILL.md
---
name: validate
description: Deep validation of defence preparation configuration - checks schema, files, and MCP connectivity
disable-model-invocation: true
allowed-tools: Read, Bash, Glob, WebFetch
---

# Deep Configuration Validation

Perform thorough validation of the PhD defence preparation setup.

## Validation Levels

### Level 1: Schema Validation
Read defence-config.yaml and validate against the expected schema:
- All required fields present (opponent name, thesis path)
- ORCID format valid (XXXX-XXXX-XXXX-XXXX)
- URLs are valid format
- At least one opponent has role: primary
- No unknown fields (warn, don't error)

### Level 2: File Existence
- Thesis file exists at the configured path
- .defence/ directory exists with expected subdirectories
- .defence/status.json exists and is valid JSON

### Level 3: MCP Server Reachability
- If .mcp.json exists, check that configured servers can be reached
- Report which MCP tools are available

### Level 4: Completeness Assessment
- Which optional fields are missing that would improve results
- Suggestions for improving the configuration

## Output Format

For each check, report:
- PASS / WARN / FAIL with clear explanation
- For FAIL: specific fix suggestion

Group by severity: failures first, then warnings, then passes.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `.claude/commands/*.md` | `.claude/skills/*/SKILL.md` | Claude Code v1.0+ (late 2025) | Skills support frontmatter, supporting files, model invocation control. Commands still work as fallback. |
| Task tool for subagents | Agent tool for subagents | Claude Code v2.1.63 (2026) | Renamed from Task to Agent. Old name still works as alias. |
| Manual YAML type definitions | zod z.infer<> for TypeScript types | zod v3+ | Single source of truth for both runtime validation and compile-time types |

**Deprecated/outdated:**
- `.claude/commands/` directory: Still works but `.claude/skills/` is recommended. For plugin skills, use the plugin `skills/` directory.
- `Task` tool name: Renamed to `Agent` tool. `Task` still works as an alias.

## Open Questions

1. **OpenCode Plugin Compatibility**
   - What we know: OpenCode reads `.claude/skills/` but does NOT support `.claude-plugin/` structure. OpenCode agent definitions go in `.opencode/agents/`, not `.claude/agents/`.
   - What's unclear: Whether OpenCode can be made to discover plugin skills from the root `skills/` directory, or if duplication is required.
   - Recommendation: Create a small OpenCode compatibility section in README. For COMP-02, accept that OpenCode users may need to use skills from `.claude/skills/` with hyphenated names (e.g., `/defence-prep-setup`), or provide a setup script that creates symlinks. This is a minor UX difference, not a functional gap.

2. **Config File Location When Using --plugin-dir**
   - What we know: When running `claude --plugin-dir .`, the working directory is the project root. Skills reference `defence-config.yaml` at the project root.
   - What's unclear: Whether `--plugin-dir .` changes any path resolution behavior.
   - Recommendation: Use relative paths from the working directory (not from the plugin directory) in all skill instructions. Test during implementation.

3. **AskUserQuestion in Plugin Skills**
   - What we know: AskUserQuestion works in inline skills and foreground subagents. Plugin skills follow the same execution model as project skills.
   - What's unclear: Whether plugin skills have any restrictions on AskUserQuestion compared to project skills.
   - Recommendation: HIGH confidence this works -- plugin skills are just namespaced project skills. Verify during implementation.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^3.x |
| Config file | vitest.config.ts (none yet -- Wave 0) |
| Quick run command | `npx vitest run src/config/` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CONF-01 | Opponent details parsed from YAML | unit | `npx vitest run src/config/schema.test.ts` | No -- Wave 0 |
| CONF-02 | Thesis path parsed from YAML | unit | `npx vitest run src/config/schema.test.ts` | No -- Wave 0 |
| CONF-03 | API keys parsed as optional | unit | `npx vitest run src/config/schema.test.ts` | No -- Wave 0 |
| CONF-04 | Invalid config produces clear errors | unit | `npx vitest run src/config/validation.test.ts` | No -- Wave 0 |
| CONF-05 | Guided setup creates valid config | manual-only | Manual: invoke /defence-prep:setup and verify output | N/A (interactive skill) |
| CONF-06 | .defence/ directory created with structure | unit | `npx vitest run src/config/directory.test.ts` | No -- Wave 0 |
| COMP-01 | Works in Claude Code | smoke | Manual: run `claude --plugin-dir .` and invoke /defence-prep:status | N/A (integration) |
| COMP-02 | Works in OpenCode | smoke | Manual: run `opencode` and invoke /defence-prep-setup | N/A (integration) |
| COMP-03 | All interactions via slash commands | smoke | Manual: verify /help shows all 5 skills | N/A (integration) |
| DOCS-01 | README has setup instructions | manual-only | Manual: follow README steps on clean clone | N/A (documentation) |
| DOCS-03 | README has example config | manual-only | Manual: copy example config, run validate | N/A (documentation) |

### Sampling Rate
- **Per task commit:** `npx vitest run src/config/`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green + manual smoke test of all 5 slash commands

### Wave 0 Gaps
- [ ] `vitest.config.ts` -- Vitest configuration file
- [ ] `src/config/schema.test.ts` -- Tests for zod schema (CONF-01, CONF-02, CONF-03)
- [ ] `src/config/validation.test.ts` -- Tests for validation error formatting (CONF-04)
- [ ] `src/config/directory.test.ts` -- Tests for .defence/ directory creation (CONF-06)
- [ ] Framework install: `npm install -D vitest` -- if none detected
- [ ] `package.json` -- Project package.json with test scripts

## Sources

### Primary (HIGH confidence)
- [Claude Code Skills Documentation](https://code.claude.com/docs/en/skills) -- Complete SKILL.md frontmatter reference, invocation control, argument passing, context:fork pattern
- [Claude Code Sub-agents Documentation](https://code.claude.com/docs/en/sub-agents) -- Agent definitions, YAML frontmatter, tool restrictions, AskUserQuestion in subagents
- [Claude Code Plugins Documentation](https://code.claude.com/docs/en/plugins) -- Plugin structure, skill namespacing with colon separator, --plugin-dir flag, plugin.json manifest
- [Zod Official Documentation](https://zod.dev/) -- Schema definition, safeParse, error formatting, type inference
- [js-yaml on npm](https://www.npmjs.com/package/js-yaml) -- YAML 1.2 parsing and serialization

### Secondary (MEDIUM confidence)
- [OpenCode Skills Documentation](https://opencode.ai/docs/skills/) -- Discovery from .claude/skills/, frontmatter fields (more limited than Claude Code)
- [OpenCode Agents Documentation](https://opencode.ai/docs/agents/) -- Agent definition in .opencode/agents/, no .claude-plugin/ support confirmed
- [Claude Code Memory Documentation](https://code.claude.com/docs/en/memory) -- CLAUDE.md format, hierarchy, @imports

### Tertiary (LOW confidence)
- [Claude Code to OpenCode migration gist](https://gist.github.com/RichardHightower/827c4b655f894a1dd2d14b15be6a33c0) -- Community migration notes, may not reflect latest OpenCode version

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- js-yaml and zod are stable, well-documented, verified via npm and official docs
- Architecture: HIGH -- Plugin structure, skill patterns, and config validation are all documented Claude Code features
- Pitfalls: HIGH -- Colon naming issue verified against official docs; OpenCode gap confirmed via OpenCode docs
- Compatibility: MEDIUM -- OpenCode's exact behavior with plugin-structured repos needs implementation-time verification

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (30 days -- stable domain, no fast-moving dependencies)
