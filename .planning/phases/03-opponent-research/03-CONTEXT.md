# Phase 3: Opponent Research - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Retrieve and synthesize opponent's publications, research themes, and methodologies from academic APIs (PubMed, Semantic Scholar, OpenAlex, arXiv, ORCID). Produce a comprehensive opponent profile with uncited relevant papers flagged. Document MCP server setup in README. Does not perform thesis analysis or question prediction — those are later phases.

</domain>

<decisions>
## Implementation Decisions

### Data source behavior
- When PubMed credentials are missing: warn the user clearly that PubMed was skipped, suggest how to add credentials, then continue with other sources
- API failure handling: retry failed sources 2-3 times with backoff, then continue with whatever succeeded. Opponent profile notes which sources were used and which failed
- Search strategy: use all available identifiers together (ORCID, institution, known_papers, name) for highest precision across all sources
- Publication cap: retrieve up to ~50 most recent publications per opponent. Sufficient for comprehensive profiling without drowning in a prolific researcher's full corpus
- Query orchestration: all sources queried in parallel, results merged and deduplicated after

### Opponent profile output
- Two-tier theme extraction: (1) LLM synthesis on all publication titles and abstracts for broad research themes and methodological preferences, (2) deep-dive analysis of opponent papers that overlap with thesis themes to extract the opponent's specific perspectives and potential question angles
- Single comprehensive profile per opponent: one `opponent-profile.md` with sections for bio/affiliation, research themes, methodologies, key publications, thesis-relevant deep-dive papers, and full publication list. JSON companion for downstream agents
- All opponents get the same research depth in v1 (no primary vs secondary differentiation yet)
- Full publication list included with thesis-relevant papers prominently flagged

### Uncited paper detection
- Relevance determination: LLM agent compares each opponent paper's title + abstract against thesis section summaries to find semantic relevance
- Bibliography matching: DOI/PMID matching first (exact), then fuzzy title + author matching for papers without matching identifiers. Uses thesis references extracted by Phase 2
- Presentation: dedicated "Uncited Relevant Papers" section within the opponent profile, each entry with paper details, which thesis sections it's relevant to, and why it matters
- Depth: fetch abstracts when available from APIs for uncited relevant papers so deep-dive analysis has more context. Fall back to title-only if no abstract available

### MCP server architecture
- Use two existing MCP servers: **pubmedmcp** (cyanheads) for PubMed E-utilities + **Academix** for Semantic Scholar/OpenAlex/arXiv/CrossRef
- ORCID: direct API call from research agent (simple public API, no MCP needed)
- Research agent discovers available MCP tools and uses them — consistent MCP-based pattern
- README: example-driven documentation section showing how to add custom field-specific MCP servers, with a concrete example (e.g., adding a chemistry database MCP) showing .mcp.json entry and agent discovery

### Claude's Discretion
- Deduplication algorithm (DOI-based, title similarity threshold, etc.)
- Exact opponent profile JSON schema
- How to handle opponents with very common names and no ORCID/institution
- Retry backoff strategy and timing
- LLM prompt design for theme extraction and relevance comparison
- How to structure the deep-dive analysis of thesis-overlapping papers

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — OPPO-01 through OPPO-08 (opponent research), DOCS-04 (MCP documentation)

### Architecture & data sources
- `.planning/research/ARCHITECTURE.md` — Pattern 4: MCP-Based Extensible Data Sources (`.mcp.json` config, pubmedmcp example, agent MCP discovery)
- `.planning/research/FEATURES.md` — Opponent publication retrieval priorities, existing MCP servers (Academix, pubmedmcp), API source recommendations

### Existing MCP servers
- [Academix MCP](https://github.com/xingyulu23/Academix) — Aggregates OpenAlex, DBLP, Semantic Scholar, arXiv, CrossRef
- [pubmedmcp](https://github.com/cyanheads/pubmed-mcp-server) — PubMed E-utilities MCP server, runs via `uvx pubmedmcp@latest`

### Prior phase context
- `.planning/phases/01-foundation-configuration/01-CONTEXT.md` — Config schema decisions: opponent fields (name, role, institution, orcid, links, known_papers), api_keys schema, `.defence/opponent/` directory
- `.planning/phases/02-thesis-parsing/02-CONTEXT.md` — Thesis output structure: `thesis.json` with sections and references array, dual JSON + markdown output pattern

### Code references
- `src/config/schema.ts` — OpponentSchema, ApiKeysSchema (ncbi_api_key, semantic_scholar_api_key)
- `src/config/defaults.ts` — DEFENCE_DIRS includes "opponent", DEFAULT_STATUS.opponents tracking
- `src/thesis/types.ts` — ThesisStructure.references (bibliography strings for uncited paper matching)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/config/loader.ts` — `loadConfig()` returns discriminated union; research agent reads opponent details and API keys from config
- `src/config/schema.ts` — `OpponentSchema` with name, role, institution, orcid, links, known_papers; `ApiKeysSchema` with ncbi_api_key, semantic_scholar_api_key
- `src/config/defaults.ts` — `DEFENCE_DIR`, `DEFENCE_DIRS` (includes "opponent"), `DEFAULT_STATUS` with opponents tracking field
- `src/thesis/types.ts` — `ThesisStructure.references` array provides the thesis bibliography for uncited paper detection

### Established Patterns
- Discriminated union returns (`{ success: true, data } | { success: false, error }`)
- Zod schemas with safeParse for validation
- Dual output: JSON as canonical data source for agents + markdown for human review
- File-based inter-agent communication via `.defence/` directory
- `.mcp.json` for MCP server configuration (pattern defined in ARCHITECTURE.md)

### Integration Points
- Input: reads opponent details from `defence-config.yaml` via loadConfig()
- Input: reads thesis references from `.defence/thesis/thesis.json` for uncited paper detection
- Output: writes to `.defence/opponent/` (opponent-profile.md, opponent-profile.json per opponent)
- Status: updates `opponents` field in `.defence/status.json` on completion
- MCP: pubmedmcp and Academix configured in `.mcp.json`
- Downstream: Phase 4 analysis agents read opponent profiles for overlap mapping; Phase 5 uses profiles for question prediction

</code_context>

<specifics>
## Specific Ideas

- Deep-dive into thesis-overlapping papers is critical — the opponent will likely ask questions from the perspective of their own related work. Extract their specific viewpoints and methodological preferences from these papers
- Use existing MCP servers (Academix, pubmedmcp) rather than building custom API integrations — the research docs explicitly recommend "Don't build from scratch — integrate"
- Every publication in the profile must be backed by a verified identifier (DOI/PMID) per success criterion 1

</specifics>

<deferred>
## Deferred Ideas

- Primary vs secondary opponent differentiation in research depth — deferred, all opponents get same treatment in v1
- Full-text fetching for open-access uncited papers — v2 enhancement, abstracts sufficient for v1
- Google Scholar integration — no official API, ToS issues. Use Semantic Scholar + OpenAlex via Academix instead

</deferred>

---

*Phase: 03-opponent-research*
*Context gathered: 2026-03-16*
