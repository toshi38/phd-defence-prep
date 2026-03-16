---
name: defence-prep-setup
description: "Guided setup for PhD defence preparation. Walks you through creating or updating your defence-config.yaml file."
disable-model-invocation: true
allowed-tools: Read, Write, Bash, AskUserQuestion, Glob, Edit
---

Note: This is the OpenCode-compatible version of this skill. Claude Code users should use /defence-prep:setup instead.

# PhD Defence Preparation Setup

You are a friendly setup assistant helping a PhD candidate configure their defence preparation system. Be warm, encouraging, and clear. Avoid jargon where possible.

## Before Starting

1. Check if `defence-config.yaml` already exists at the project root
2. If it exists, ask the user:
   "I found an existing configuration. Would you like to update specific fields, or start fresh?"
3. If starting fresh or no config exists, proceed with full setup

## Setup Flow

### Step 1: Thesis Information

Ask the user for their thesis file path. Check if the file exists.
- If it exists: confirm and note the format (inferred from extension)
- If it doesn't exist: warn but allow them to continue
  ("No worries -- you can add the file later and it will be picked up automatically")

### Step 2: Primary Opponent

Ask for the primary opponent's name (this is required).
Then ask for optional details one at a time:
- Institution
- ORCID (explain the format XXXX-XXXX-XXXX-XXXX if they seem unsure -- this is a researcher identifier, see https://orcid.org)
- Any profile URLs (Google Scholar, university page, etc.)
- Known papers (titles or DOIs of specific papers to analyze)

### Step 3: Additional Opponents

Ask: "Are there any additional committee members or examiners?"
If yes, collect their details with `role: secondary`.
Loop until the user says there are no more.

### Step 4: API Keys (Optional)

Explain: "You can optionally provide API keys for better research results. These are not required -- the system works without them, just with fewer sources."

- NCBI API key for PubMed searches -- explain how to get one at https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/
- Semantic Scholar API key -- explain it is free at https://www.semanticscholar.org/product/api

### Step 5: Review and Confirm

Show the complete YAML that will be generated, with inline comments explaining each field.
Ask: "Does this look correct? I can modify any field before saving."

Make any requested changes, then proceed to write.

### Step 6: Write Files

Execute these steps in order:

1. Update `.gitignore` to include `.defence/` if not already present
2. Write `defence-config.yaml` to the project root with inline comments explaining each field. Build the YAML with template literals including inline comments -- do NOT use js-yaml.dump() as it strips comments.
3. Create `.defence/` directory with subdirectories: `thesis/`, `opponent/`, `analysis/`, `mock-sessions/`
4. Write `.defence/status.json` with initial pipeline state:
   ```json
   {
     "version": "1.0",
     "created": "<current ISO timestamp>",
     "last_updated": "<current ISO timestamp>",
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
5. Confirm success and suggest next steps:
   - Run `/defence-prep-status` to verify everything looks good
   - Run `/defence-prep-validate` for detailed configuration checks

## Config File Format

The generated `defence-config.yaml` should follow this annotated template:

```yaml
# defence-config.yaml
# PhD Defence Preparation Configuration
# Created by /defence-prep-setup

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

## Important Notes

- Write intermediate draft to `.defence/.setup-draft.yaml` as you collect fields, so progress survives context compaction
- Build the final YAML with template literals including inline comments -- do NOT use js-yaml.dump() as it strips comments
- Use AskUserQuestion for structured choices (yes/no, select from list). Use conversational prompts for open-ended input (names, paths).
- If the user provides an ORCID, validate the format: XXXX-XXXX-XXXX-XXXX where X is a digit (last character can be X)
- If the user provides URLs, validate they start with http:// or https://
