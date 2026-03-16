# Phase 2: Thesis Parsing - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Parse PDF and markdown theses into section-level chunks stored in `.defence/thesis/` for downstream analysis agents. Extracts chapter/section structure, handles academic PDF features (columns, footnotes, figure captions, table captions), and produces both structured JSON and human-readable markdown output. LaTeX and Word support are deferred to v2.

</domain>

<decisions>
## Implementation Decisions

### Parsed output structure
- Dual output: JSON as structured data + individual markdown files per section for human review
- A separate TOC/structure map file (e.g., `thesis-structure.md`) showing the full hierarchy at a glance
- Both formats live in `.defence/thesis/`

### Chunking granularity
- Section-level chunking by default (each numbered section like 2.1, 2.2 becomes a chunk)
- Very long sections with sub-sections (e.g., 3.2.1, 3.2.2) are split at sub-section boundaries
- Preserve original thesis section numbering — analysis agents reference exact section numbers so the candidate recognizes them
- Downstream note for Phase 4: at least one analysis agent must do a holistic cross-section pass (not just section-by-section analysis) to catch contradictions, narrative gaps, and argument coherence issues across the full thesis

### Academic content handling
- **Figures:** Extract images from PDFs into `.defence/thesis/images/` and link them in the section markdown files so multimodal agents can review them
- **Tables:** Convert table data to markdown tables where possible, inline in the section where they appear
- **Footnotes:** Inline at the bottom of the section where they're referenced, preserving context
- **References/bibliography:** Extract into a dedicated separate file (e.g., `references.md` or `references.json`) for the literature gap agent in Phase 4

### Format detection
- Auto-detect format from file extension when `thesis.format` is not set in config (.pdf → PDF parser, .md → markdown parser)
- Fail with a clear error if extension is unrecognized or unsupported in v1
- Unsupported formats (LaTeX, Word): clear error message with guidance ("LaTeX/Word support coming in v2. For now, export to PDF or convert to markdown.")

### Claude's Discretion
- Section file naming convention (numbered with title slugs vs numbered only)
- Whether JSON or markdown files are the canonical source for agents
- PDF parsing library/tool choice
- Exact structure of thesis.json schema
- How to handle sections that are too short to be useful chunks
- Image extraction implementation details and fallback behavior

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — THES-01 through THES-05 (thesis parsing requirements)

### Project context
- `.planning/PROJECT.md` — Constraints on privacy (no thesis content to third-party services beyond LLM), input format requirements
- `.planning/phases/01-foundation-configuration/01-CONTEXT.md` — Config schema decisions: `thesis.path` (required), `thesis.format` (optional enum), `.defence/thesis/` directory structure

### Architecture
- `src/config/schema.ts` — ThesisSchema definition (path, format, title, field fields)
- `src/config/defaults.ts` — DEFENCE_DIRS includes "thesis", createDefenceDirectories() bootstraps the directory

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/config/loader.ts` — `loadConfig()` returns discriminated union; thesis parser should use this to read thesis path and format from config
- `src/config/defaults.ts` — `DEFENCE_DIR`, `DEFENCE_DIRS` constants for consistent path references; `DEFAULT_STATUS` with `thesis_parsed: boolean` flag
- `src/config/schema.ts` — `ThesisSchema` with format enum (`pdf`, `markdown`, `latex`, `docx`) — parser should respect this

### Established Patterns
- Zod schemas for validation with safeParse
- Discriminated union returns for error handling
- File-based inter-agent communication via `.defence/` directory

### Integration Points
- Input: reads `thesis.path` and `thesis.format` from `defence-config.yaml` via loadConfig()
- Output: writes to `.defence/thesis/` (markdown files, JSON, images, TOC, references)
- Status: updates `thesis_parsed` in `.defence/status.json` on completion
- Downstream: Phase 4 analysis agents read from `.defence/thesis/` for section-level and cross-section analysis

</code_context>

<specifics>
## Specific Ideas

- Figures should be extractable and viewable by multimodal agents — not just captions
- References as a dedicated file enables the Phase 4 literature gap agent to work efficiently without parsing them out of section chunks
- The holistic cross-section check is a Phase 4 analysis concern, but the chunking design here should not prevent it — agents need access to both individual sections and the full thesis structure
- Word (.docx) support: Claude Code's Read tool can handle .docx natively — consider leveraging this in a future phase rather than building a custom parser

</specifics>

<deferred>
## Deferred Ideas

- Word (.docx) parsing — v2 feature (FMT-02). Consider using Claude Code's native Read tool for .docx or an open-source library
- LaTeX (.tex) parsing — v2 feature (FMT-01)
- Holistic cross-section analysis agent — Phase 4 concern, noted in decisions so it flows downstream

</deferred>

---

*Phase: 02-thesis-parsing*
*Context gathered: 2026-03-16*
