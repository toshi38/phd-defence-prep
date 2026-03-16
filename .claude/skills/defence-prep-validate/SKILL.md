---
name: defence-prep-validate
description: "Deep validation of defence preparation configuration - checks schema, files, and MCP connectivity"
disable-model-invocation: true
allowed-tools: Read, Bash, Glob, WebFetch
---

Note: This is the OpenCode-compatible version of this skill. Claude Code users should use /defence-prep:validate instead.

# Deep Configuration Validation

Perform thorough validation of the PhD defence preparation setup. This goes deeper than the light checks in `/defence-prep-status`.

## Validation Levels

### Level 1: Schema Validation

Read `defence-config.yaml` and validate against the expected schema (defined in `src/config/schema.ts`):

- **Required fields**: `thesis.path` must be a non-empty string; `opponents` must be an array with at least one entry; each opponent must have a `name`
- **Primary opponent**: At least one opponent must have `role: primary`
- **ORCID format**: If provided, must match XXXX-XXXX-XXXX-XXXX (where X is digit, last char can be X)
- **URL format**: Any URLs in `links` arrays must be valid URLs
- **Thesis format**: If `thesis.format` is provided, must be one of: pdf, markdown, latex, docx
- **Unknown fields**: Warn (do not error) if the YAML contains fields not in the schema
- **API keys**: If `api_keys` section exists, validate key names are recognized (`ncbi_api_key`, `semantic_scholar_api_key`)

Report each check as PASS, WARN, or FAIL.

### Level 2: File Existence

- **Thesis file**: Does the file at `thesis.path` actually exist? (WARN if missing, not FAIL -- user may add it later)
- **Output directory**: Does `.defence/` exist with expected subdirectories (`thesis/`, `opponent/`, `analysis/`, `mock-sessions/`)?
- **Status file**: Does `.defence/status.json` exist and contain valid JSON?
- **Config file encoding**: Is `defence-config.yaml` valid UTF-8?

Report each check as PASS, WARN, or FAIL.

### Level 3: MCP Server Reachability

- If `.mcp.json` exists, read it and check configured MCP servers
- Report which servers are configured and what tools they provide
- If no `.mcp.json` exists, report as informational (not a failure)

Report each check as PASS, WARN, or FAIL.

### Level 4: Completeness Assessment

Review which optional fields are missing that would improve results:

- Opponent institution (helps narrow research profile)
- Opponent ORCID (enables precise publication matching)
- Opponent profile URLs (provides additional research context)
- Opponent known papers (seeds the research process)
- Thesis title and field (improves overlap analysis)
- API keys (enables more data sources)

Provide specific suggestions for the most impactful improvements.

## Output Format

Group results by severity, with the most critical issues first:

```
Configuration Validation Report
================================

FAILURES (must fix):
  [FAIL] description -- how to fix

WARNINGS (recommended):
  [WARN] description -- suggestion

PASSED:
  [PASS] description

Completeness: X/Y optional fields configured
Recommendation: [most impactful next step]
```

If there are no failures, congratulate the user and suggest running `/defence-prep-prepare` when ready.

If there are failures, provide specific fix instructions for each one.
