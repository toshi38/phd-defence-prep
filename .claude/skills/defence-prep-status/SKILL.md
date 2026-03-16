---
name: defence-prep-status
description: "Show PhD defence preparation status - config validity, pipeline progress, and what to do next"
disable-model-invocation: true
allowed-tools: Read, Bash, Glob
---

Note: This is the OpenCode-compatible version of this skill. Claude Code users should use /defence-prep:status instead.

# Defence Preparation Status

Check the current state of the PhD defence preparation system and report a clear summary.

## Checks to Perform

1. **Config file**: Does `defence-config.yaml` exist at the project root? If yes, read it and perform light validation:
   - Is it valid YAML?
   - Does it have the required fields (thesis.path, at least one opponent with name)?
   - Does at least one opponent have `role: primary`?
   - Report which fields are populated and which are missing.

2. **Thesis file**: If a thesis path is configured, check whether the file actually exists at that path.

3. **Output directory**: Does `.defence/` exist? Which subdirectories are present (`thesis/`, `opponent/`, `analysis/`, `mock-sessions/`)?

4. **Pipeline state**: Read `.defence/status.json` if it exists. Report which pipeline stages are complete, in progress, or pending:
   - Config validated
   - Thesis parsed
   - Opponent research (per opponent)
   - Analyses (methodology, literature, logic, overlap)
   - Questions generated
   - Mock sessions conducted

5. **MCP servers**: Check if `.mcp.json` exists and list any configured MCP servers.

## Output Format

Present a clear summary using this template:

```
Defence Preparation Status
==========================
Config:    [valid/invalid/missing] - defence-config.yaml
Thesis:    [found/not found/not configured] - path/to/thesis.pdf
Output:    [ready/not created] - .defence/
Pipeline:  [X/Y stages complete]

Opponents: N primary, M secondary
Next step: [what the user should do next]
```

After the summary, provide details for any issues found.

If config is invalid, show specific issues and suggest running `/defence-prep-validate` for detailed diagnostics.

## Next Step Logic

Determine the recommended next step based on current state:

- If no config exists: "Run `/defence-prep-setup` to create your configuration"
- If config is invalid: "Run `/defence-prep-validate` to see detailed issues, then fix your `defence-config.yaml`"
- If config is valid but thesis file missing: "Add your thesis file at the configured path"
- If config is valid and thesis exists but pipeline not started: "Run `/defence-prep-prepare` to start the preparation pipeline"
- If pipeline is in progress: "Pipeline is running -- check back for updates"
- If pipeline is complete: "Run `/defence-prep-mock-defence` to practice with a mock defence session"
