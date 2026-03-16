# Phase 3: Opponent Research - Research

**Researched:** 2026-03-16
**Domain:** Academic API integration, MCP server configuration, publication deduplication, LLM-based research profiling
**Confidence:** HIGH

## Summary

Phase 3 builds the opponent research pipeline: a subagent that queries multiple academic data sources (PubMed via MCP, Semantic Scholar/OpenAlex/arXiv/CrossRef via Academix MCP, ORCID via direct HTTP), merges and deduplicates results, produces a comprehensive opponent profile with research themes and methodology preferences, and flags opponent publications relevant to the thesis that are NOT cited. All data source access goes through MCP servers except ORCID (simple public REST API, no MCP needed). The phase also adds MCP server documentation to the README.

The two MCP servers are well-established packages: **Academix** (`uv tool install academix`) provides 8 tools across 5 databases, and **@cyanheads/pubmed-mcp-server** (`npx @cyanheads/pubmed-mcp-server@latest`) provides 7 PubMed-specific tools. Both are configured in `.mcp.json`. The ORCID public API at `pub.orcid.org` requires no authentication for public data and returns works, employment, and biographical information.

**Primary recommendation:** Build a TypeScript opponent research module (`src/opponent/`) with types, deduplication logic, and profile writer. Build a subagent prompt (`.claude/agents/opponent-researcher.md`) that uses MCP tools and ORCID API to gather publications, then calls the deduplication and profile generation code. All publications must carry verified identifiers (DOI/PMID). The subagent uses LLM synthesis for theme extraction and relevance comparison against thesis sections.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- When PubMed credentials are missing: warn the user clearly that PubMed was skipped, suggest how to add credentials, then continue with other sources
- API failure handling: retry failed sources 2-3 times with backoff, then continue with whatever succeeded. Opponent profile notes which sources were used and which failed
- Search strategy: use all available identifiers together (ORCID, institution, known_papers, name) for highest precision across all sources
- Publication cap: retrieve up to ~50 most recent publications per opponent
- Query orchestration: all sources queried in parallel, results merged and deduplicated after
- Two-tier theme extraction: (1) LLM synthesis on all publication titles and abstracts for broad research themes and methodological preferences, (2) deep-dive analysis of opponent papers that overlap with thesis themes
- Single comprehensive profile per opponent: one `opponent-profile.md` with sections for bio/affiliation, research themes, methodologies, key publications, thesis-relevant deep-dive papers, and full publication list. JSON companion for downstream agents
- All opponents get the same research depth in v1 (no primary vs secondary differentiation yet)
- Full publication list included with thesis-relevant papers prominently flagged
- Relevance determination: LLM agent compares each opponent paper's title + abstract against thesis section summaries
- Bibliography matching: DOI/PMID matching first (exact), then fuzzy title + author matching
- Dedicated "Uncited Relevant Papers" section within the opponent profile
- Fetch abstracts when available from APIs for uncited relevant papers; fall back to title-only
- Use two existing MCP servers: **pubmedmcp** (cyanheads) for PubMed + **Academix** for Semantic Scholar/OpenAlex/arXiv/CrossRef
- ORCID: direct API call from research agent (simple public API, no MCP needed)
- Research agent discovers available MCP tools and uses them
- README: example-driven documentation section showing how to add custom field-specific MCP servers

### Claude's Discretion
- Deduplication algorithm (DOI-based, title similarity threshold, etc.)
- Exact opponent profile JSON schema
- How to handle opponents with very common names and no ORCID/institution
- Retry backoff strategy and timing
- LLM prompt design for theme extraction and relevance comparison
- How to structure the deep-dive analysis of thesis-overlapping papers

### Deferred Ideas (OUT OF SCOPE)
- Primary vs secondary opponent differentiation in research depth
- Full-text fetching for open-access uncited papers
- Google Scholar integration
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| OPPO-01 | System retrieves opponent's publications from PubMed via MCP server (when credentials provided) | pubmedmcp server provides `pubmed_search` and `pubmed_fetch` tools; configured in `.mcp.json` with optional `NCBI_API_KEY` |
| OPPO-02 | System retrieves opponent's publications from Semantic Scholar / OpenAlex | Academix MCP provides `academic_search_author` and `academic_search_papers` tools covering both Semantic Scholar and OpenAlex |
| OPPO-03 | System retrieves opponent's preprints from arXiv | Academix MCP includes arXiv in its `academic_search_author` and `academic_search_papers` tools |
| OPPO-04 | System retrieves opponent's public profile from ORCID | ORCID public API at `pub.orcid.org/v3.0/{orcid}/record` returns name, employment, works without authentication |
| OPPO-05 | System extracts opponent's research themes and focus areas from publications | LLM synthesis on publication titles + abstracts; two-tier approach per CONTEXT.md |
| OPPO-06 | System identifies opponent's preferred methodologies from their papers | Part of tier-1 LLM synthesis; abstracts often contain methodology keywords |
| OPPO-07 | System detects opponent publications relevant to thesis that are NOT cited | DOI/PMID exact match against thesis `references.json`, then fuzzy title+author match; LLM relevance comparison for semantic matching |
| OPPO-08 | System deduplicates publications found across multiple sources | Multi-stage dedup: DOI exact match (primary), then normalized title + first author + year matching |
| DOCS-04 | README documents how to add optional MCP servers | Example-driven section showing `.mcp.json` entries for custom field-specific MCP servers |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Academix (MCP) | latest via `uvx` | Unified academic search across OpenAlex, Semantic Scholar, arXiv, DBLP, CrossRef | Purpose-built MCP aggregator covering 5 databases with 8 tools; recommended in project architecture docs |
| @cyanheads/pubmed-mcp-server (MCP) | latest via `npx` | PubMed E-utilities access (search, fetch, related, citations) | 7 tools wrapping all PubMed E-utilities; handles rate limiting and retries internally |
| ORCID Public API | v3.0 | Researcher profile data (works, employment, bio) | Free, no auth needed for public data; returns structured JSON at `pub.orcid.org` |
| zod | ^3.24.0 | Schema validation for opponent profile JSON | Already in project; used for all validation |
| vitest | ^3.0.0 | Testing | Already in project |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | - | - | All HTTP calls for ORCID are simple fetch() calls; no new npm dependencies needed |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Academix MCP | academic-mcp (PyPI) | academic-mcp covers 19 sources but is a different project; Academix is the one referenced in project architecture docs |
| Academix MCP | Direct Semantic Scholar/OpenAlex API calls | Would require custom HTTP clients, rate limiting, error handling; Academix handles all of this |
| ORCID direct API | ORCID MCP server | No stable ORCID MCP exists; the public API is simple enough (single GET request) that an MCP server adds no value |

**Installation:**
```bash
# No new npm dependencies needed for the TypeScript module
# MCP servers are configured in .mcp.json, not installed via npm

# Academix (Python-based MCP server) - user needs uv or pip
uv tool install academix

# pubmedmcp (Node-based MCP server) - runs via npx, no install needed
# Configured in .mcp.json with npx command
```

## Architecture Patterns

### Recommended Project Structure

```
src/
  opponent/
    types.ts            # OpponentProfile, Publication, DeduplicationResult types
    dedup.ts            # Deduplication logic (DOI match, title similarity)
    dedup.test.ts       # Unit tests for deduplication
    references.ts       # Thesis reference matching (DOI/PMID exact, fuzzy title+author)
    references.test.ts  # Unit tests for reference matching
    writer.ts           # Write opponent-profile.md and opponent-profile.json
    writer.test.ts      # Unit tests for writer
    index.ts            # Public exports

.claude/
  agents/
    opponent-researcher.md   # Subagent definition for opponent research

.defence/
  opponent/
    {opponent-slug}/
      opponent-profile.md    # Human-readable comprehensive profile
      opponent-profile.json  # Machine-readable profile for downstream agents
```

### Pattern 1: Subagent with MCP Tool Discovery

**What:** The opponent researcher subagent discovers and uses available MCP tools at runtime rather than hardcoding tool names.

**When:** Always. The agent prompt instructs the agent to list available tools and use the academic/pubmed ones it finds.

**Example agent prompt structure:**
```markdown
# Opponent Researcher Agent

You are researching {opponent_name} for PhD defence preparation.

## Available Information
- Name: {name}
- Institution: {institution}
- ORCID: {orcid}
- Known papers: {known_papers}
- Links: {links}

## Your Task
1. Discover available MCP tools (academic search, PubMed)
2. Query all available sources in parallel using all identifiers
3. For ORCID data: fetch https://pub.orcid.org/v3.0/{orcid}/record
4. Deduplicate results using src/opponent/dedup.ts
5. Generate opponent profile using src/opponent/writer.ts
6. Compare publications against thesis references for uncited paper detection

## Output
Write results to .defence/opponent/{slug}/
```

### Pattern 2: Multi-Source Parallel Query with Graceful Degradation

**What:** Query all data sources in parallel. If any source fails after retries, continue with whatever succeeded. The profile documents which sources were used and which failed.

**When:** Every opponent research run.

**Why:** Users may not have PubMed credentials. APIs may be temporarily down. The profile should always be generated from whatever data is available.

**Data flow:**
```
Config (opponent details)
    |
    +---> Academix MCP: academic_search_author(name) ----+
    |     academic_search_papers(name, institution)       |
    |                                                     |
    +---> PubMed MCP: pubmed_search(author:name) --------+---> Merge & Dedup
    |     (skip if no NCBI_API_KEY configured)            |
    |                                                     |
    +---> ORCID API: GET /v3.0/{orcid}/record -----------+
          (skip if no ORCID in config)
                                                          |
                                                          v
                                                   Deduplicated
                                                   Publication List
                                                          |
                                          +---------------+---------------+
                                          |                               |
                                          v                               v
                                   LLM Tier 1:                   Reference Matching:
                                   Theme extraction               DOI/PMID exact match
                                   from all titles +              then fuzzy title+author
                                   abstracts                      against thesis refs
                                          |                               |
                                          v                               v
                                   LLM Tier 2:                   "Uncited Relevant
                                   Deep-dive on                   Papers" section
                                   thesis-overlapping
                                   papers
                                          |
                                          v
                                   Opponent Profile
                                   (.md + .json)
```

### Pattern 3: Dual Output (JSON + Markdown) per Opponent

**What:** Each opponent gets an `opponent-profile.json` (canonical data for downstream agents) and an `opponent-profile.md` (human-readable with rich formatting). This follows the thesis parsing pattern.

**When:** Every opponent profile write.

**Why:** Downstream Phase 4 agents (overlap mapping, literature gap) read the JSON. Users review the markdown. Consistent with the thesis dual-output pattern established in Phase 2.

### Pattern 4: Per-Opponent Subdirectory

**What:** Each opponent's output goes in `.defence/opponent/{slug}/` where slug is a URL-safe version of the opponent's name.

**When:** Multi-opponent support is inherent in the config schema.

**Why:** Avoids filename collisions with multiple opponents. Keeps each opponent's data self-contained. The status.json `opponents` field tracks per-opponent status.

### Anti-Patterns to Avoid

- **Hardcoding MCP tool names in TypeScript:** The subagent discovers tools at runtime. TypeScript code handles data after the agent returns it, not MCP calls directly.
- **Calling external APIs from TypeScript directly (except ORCID):** Academic queries go through MCP servers, which handle rate limiting, pagination, and error handling. Only ORCID uses direct HTTP because it is a single simple GET request.
- **Building a monolithic "do everything" agent prompt:** Split the work: the subagent gathers raw data, TypeScript utilities handle dedup/matching/writing. The agent orchestrates but delegates mechanical work to code.
- **Trusting publication data without verified identifiers:** Every publication in the final profile MUST have a DOI or PMID. Publications without any verified identifier should be flagged with a warning, not silently included as if verified.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Academic paper search across multiple databases | Custom HTTP clients for each API | Academix MCP server | Handles 5 databases, rate limiting, pagination, error handling, response normalization |
| PubMed E-utilities integration | Custom NCBI API client | @cyanheads/pubmed-mcp-server | Handles E-utilities auth, rate limiting (3-10 req/s), retries, NCBI compliance |
| BibTeX generation | Custom citation formatter | Academix `academic_get_bibtex` tool | Handles format variations across databases |
| Related paper discovery | Custom similarity algorithm | Academix `academic_get_related_papers` (Semantic Scholar AI) or pubmedmcp `pubmed_related` | AI-powered recommendations from the source databases |

**Key insight:** The MCP servers abstract away the complexity of academic API integration (rate limits, pagination, auth, response format normalization). Building custom API clients for Semantic Scholar, OpenAlex, arXiv, CrossRef, and PubMed would be hundreds of lines of error-prone HTTP code that these servers already handle.

## Common Pitfalls

### Pitfall 1: Author Name Ambiguity
**What goes wrong:** Common names like "J. Smith" return thousands of irrelevant results across all sources.
**Why it happens:** Author name search alone has very low precision for common names.
**How to avoid:** Use ALL available identifiers simultaneously: ORCID (most precise), institution affiliation, known paper DOIs (to find the correct author ID in each database). Start with ORCID if available, then use the author IDs returned by each database for subsequent queries. Fall back to name + institution filtering only if no ORCID is provided.
**Warning signs:** More than ~200 results from a single source for one author likely indicates ambiguity.

### Pitfall 2: Deduplication False Negatives
**What goes wrong:** The same paper appears multiple times in the profile because titles differ slightly across sources (e.g., trailing period, different capitalization, Unicode variations, subtitle differences).
**Why it happens:** Different databases normalize titles differently. arXiv preprints may have different titles than the published version.
**How to avoid:** Multi-stage dedup: (1) DOI exact match (catches ~80% of duplicates), (2) normalize titles (lowercase, strip punctuation, collapse whitespace) + compare first author last name + year. Use a similarity threshold of ~0.85 for title comparison (Levenshtein or Jaccard on word tokens) to catch minor variations without false positives.
**Warning signs:** Profile has two entries with nearly identical titles from different sources.

### Pitfall 3: Missing PubMed Credentials Treated as Error
**What goes wrong:** System throws an error or silently produces empty results when NCBI API key is not configured.
**Why it happens:** PubMed MCP server may not start if credentials are missing, or the agent treats the absence of PubMed tools as a failure.
**How to avoid:** Check for PubMed MCP availability before attempting queries. If not available, log a clear warning ("PubMed skipped: no NCBI API key configured. Add api_keys.ncbi_api_key to defence-config.yaml for biomedical publication coverage.") and continue with other sources. The profile should document which sources were used.
**Warning signs:** Profile generation fails entirely when api_keys section is missing.

### Pitfall 4: Rate Limiting Across MCP Servers
**What goes wrong:** Parallel queries to all sources simultaneously trigger rate limits, especially on Semantic Scholar (100 requests/5 minutes without API key).
**Why it happens:** Querying 5 databases in parallel for publication search + detail fetching can generate many requests quickly.
**How to avoid:** The MCP servers handle their own rate limiting internally. However, the subagent should not issue dozens of parallel MCP tool calls simultaneously. Issue source-level parallelism (one call to Academix, one to PubMed, one ORCID fetch) rather than trying to parallelize individual page fetches.
**Warning signs:** MCP tool calls returning 429 errors or timeouts.

### Pitfall 5: ORCID Works Missing DOIs
**What goes wrong:** ORCID works entries are user-contributed and frequently lack DOIs, especially for older publications or non-journal outputs.
**Why it happens:** ORCID allows manual entry of works without external identifiers.
**How to avoid:** Use ORCID works primarily for discovery (getting titles/years), then cross-reference against Semantic Scholar/OpenAlex to find DOIs for those same publications. ORCID is a supplementary source, not a primary one for publication metadata.
**Warning signs:** Many ORCID-sourced publications in the profile lack DOIs.

### Pitfall 6: Thesis References Are Raw Strings
**What goes wrong:** DOI/PMID matching against thesis references fails because the thesis `references` array contains raw bibliography strings like "Smith, J. (2023). Title of paper. Journal Name, 15(2), 45-60.", not structured data with DOI fields.
**Why it happens:** The thesis parser extracts references as raw strings (see `ThesisStructure.references: string[]`).
**How to avoid:** The reference matching code needs to: (1) attempt to extract DOIs from reference strings using regex (`10\.\d{4,}/[^\s]+`), (2) attempt to extract PMIDs, (3) for fuzzy matching, parse author surnames and year from the reference string. Do not assume structured reference data.
**Warning signs:** Zero matches when the thesis clearly cites the opponent's work.

## Code Examples

### Opponent Profile Types (src/opponent/types.ts)

```typescript
// Recommended type definitions for opponent profiles

export interface Publication {
  title: string;
  authors: string[];
  year: number | null;
  doi: string | null;        // Verified DOI
  pmid: string | null;       // Verified PMID
  arxivId: string | null;    // arXiv identifier
  abstract: string | null;   // For theme extraction and relevance matching
  venue: string | null;      // Journal or conference
  source: DataSource[];      // Which databases returned this publication
  citationCount: number | null;
}

export type DataSource =
  | "semantic_scholar"
  | "openalex"
  | "pubmed"
  | "arxiv"
  | "crossref"
  | "dblp"
  | "orcid";

export interface OpponentProfile {
  name: string;
  slug: string;
  institution: string | null;
  orcid: string | null;
  bio: string | null;
  currentPositions: string[];

  // Research analysis (LLM-generated)
  researchThemes: ResearchTheme[];
  methodologicalPreferences: string[];

  // Publications
  publications: Publication[];
  totalFound: number;

  // Thesis relevance
  thesisRelevantPapers: RelevantPaper[];
  uncitedRelevantPapers: UncitedPaper[];

  // Metadata
  sourcesUsed: DataSource[];
  sourcesFailed: DataSource[];
  sourceWarnings: string[];
  researchedAt: string; // ISO 8601
  publicationCap: number;
}

export interface ResearchTheme {
  name: string;
  description: string;
  representativePapers: string[]; // DOIs
}

export interface RelevantPaper {
  publication: Publication;
  relevantToSections: string[];    // Thesis section IDs
  relevanceReason: string;         // LLM-generated explanation
}

export interface UncitedPaper extends RelevantPaper {
  suggestedImportance: "high" | "medium" | "low";
  whyItMatters: string;            // LLM-generated explanation
}

export interface DeduplicationResult {
  unique: Publication[];
  duplicatesRemoved: number;
  mergeLog: Array<{
    kept: string;     // DOI or title of kept publication
    merged: string;   // DOI or title of merged duplicate
    reason: string;   // Why considered duplicate
  }>;
}
```

### DOI Extraction from Raw Reference Strings

```typescript
// Extract DOIs from raw bibliography strings
// Source: Standard DOI regex pattern (doi.org specification)

const DOI_REGEX = /\b(10\.\d{4,}(?:\.\d+)*\/[^\s,;)\]]+)/gi;

export function extractDoisFromReferences(references: string[]): Map<string, string> {
  const doiToRef = new Map<string, string>();
  for (const ref of references) {
    const matches = ref.match(DOI_REGEX);
    if (matches) {
      for (const doi of matches) {
        // Normalize: lowercase, strip trailing punctuation
        const normalized = doi.toLowerCase().replace(/[.)]+$/, "");
        doiToRef.set(normalized, ref);
      }
    }
  }
  return doiToRef;
}
```

### Title Normalization for Fuzzy Matching

```typescript
// Normalize titles for comparison across databases
// Source: Based on systematic review deduplication best practices
// (PMC10789108, PMC4613377)

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, "")   // Remove punctuation
    .replace(/\s+/g, " ")      // Collapse whitespace
    .trim();
}

export function titleSimilarity(a: string, b: string): number {
  const wordsA = new Set(normalizeTitle(a).split(" "));
  const wordsB = new Set(normalizeTitle(b).split(" "));

  const intersection = new Set([...wordsA].filter(w => wordsB.has(w)));
  const union = new Set([...wordsA, ...wordsB]);

  return intersection.size / union.size; // Jaccard similarity
}

// Threshold: 0.85 balances catching variations vs. false positives
export const TITLE_SIMILARITY_THRESHOLD = 0.85;
```

### Opponent Slug Generation

```typescript
// Generate a filesystem-safe slug from opponent name
// Consistent with thesis writer's slugify pattern

export function opponentSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
// "Prof. Jane Smith" -> "prof-jane-smith"
// "Dr. Maria Garcia-Lopez" -> "dr-maria-garcia-lopez"
```

### ORCID Public API Fetch

```typescript
// Fetch ORCID public profile data
// Source: ORCID Public API v3.0 (pub.orcid.org)
// No authentication required for public data

export async function fetchOrcidProfile(orcid: string): Promise<OrcidData | null> {
  const url = `https://pub.orcid.org/v3.0/${orcid}/record`;

  try {
    const response = await fetch(url, {
      headers: { "Accept": "application/json" },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return parseOrcidResponse(data);
  } catch {
    return null;
  }
}

interface OrcidData {
  name: string;
  bio: string | null;
  currentPositions: Array<{ institution: string; department: string | null; role: string | null }>;
  works: Array<{ title: string; doi: string | null; year: number | null; type: string }>;
}
```

### .mcp.json Configuration

```json
{
  "mcpServers": {
    "academix": {
      "command": "uvx",
      "args": ["academix"],
      "env": {
        "ACADEMIX_EMAIL": "user@example.com",
        "SEMANTIC_SCHOLAR_API_KEY": "${SEMANTIC_SCHOLAR_API_KEY}"
      }
    },
    "pubmed": {
      "command": "npx",
      "args": ["-y", "@cyanheads/pubmed-mcp-server@latest"],
      "env": {
        "NCBI_API_KEY": "${NCBI_API_KEY}",
        "MCP_TRANSPORT_TYPE": "stdio"
      }
    }
  }
}
```

**Note on environment variable substitution:** Claude Code's `.mcp.json` supports `${VAR}` syntax for environment variables. Users set `NCBI_API_KEY` and `SEMANTIC_SCHOLAR_API_KEY` in their shell environment. The config in `defence-config.yaml` (api_keys section) is for documentation purposes and for agents to check whether keys are available; the actual keys are passed to MCP servers via shell environment variables.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Custom HTTP clients per academic API | MCP servers that abstract API complexity | 2025 (MCP ecosystem maturation) | No need to build/maintain HTTP clients for 5+ APIs |
| Google Scholar scraping | Semantic Scholar + OpenAlex APIs | 2023-2024 (OpenAlex launch, Google Scholar ToS enforcement) | Reliable, legal, structured data access |
| Single-source publication search | Multi-source aggregation with deduplication | Always best practice | More complete coverage; no single source has everything |
| OpenAlex free unlimited access | OpenAlex requires API key (100K credits/day free) | February 2025 | Academix MCP may need `ACADEMIX_EMAIL` for polite pool access |

**Deprecated/outdated:**
- Google Scholar API: Never existed officially. Scraping violates ToS. Use Semantic Scholar + OpenAlex instead.
- ORCID v2.0 API: Superseded by v3.0. Use `pub.orcid.org/v3.0/` endpoints.
- pubmedmcp via `uvx`: The CONTEXT.md references `uvx pubmedmcp@latest` but the actual package is `@cyanheads/pubmed-mcp-server` on npm, run via `npx`. The `grll/pubmedmcp` Python package is a different, older project.

## Open Questions

1. **Academix `uvx` vs source install**
   - What we know: Academix is on PyPI and can be installed via `uv tool install academix`. The README also shows `uvx academix` as a run command.
   - What's unclear: Whether `uvx academix` works reliably for `.mcp.json` (the `command: "uvx"` pattern) or whether it requires a full `uv tool install` first. The MCP server needs to keep running as a process.
   - Recommendation: Use `"command": "uvx", "args": ["academix"]` in `.mcp.json`. If this fails during testing, fall back to `"command": "uv", "args": ["tool", "run", "academix"]` or document that users need `uv tool install academix` first.

2. **Semantic Scholar Rate Limits Without API Key**
   - What we know: 100 requests per 5 minutes without a key. With a key: higher limits (exact number unclear).
   - What's unclear: Whether Academix handles rate limiting internally or passes 429 errors through to the caller.
   - Recommendation: The subagent should handle gracefully if Academix returns rate limit errors. The profile should note if Semantic Scholar data was limited. Document that `semantic_scholar_api_key` in config improves results.

3. **MCP Server Environment Variable Passthrough**
   - What we know: `.mcp.json` supports `${VAR}` syntax for env vars. The config schema has `api_keys.ncbi_api_key` and `api_keys.semantic_scholar_api_key`.
   - What's unclear: Whether the subagent should read API keys from the config file and set them, or whether `.mcp.json` env vars are sufficient. Users may configure keys in the YAML config but not set shell environment variables.
   - Recommendation: Document both paths. The `.mcp.json` reads from shell environment. The YAML config is for agent awareness of what's available. If there's a mismatch, the validate command should warn.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest ^3.0.0 |
| Config file | `vitest.config.ts` (exists, minimal config with globals: true) |
| Quick run command | `npx vitest run src/opponent/` |
| Full suite command | `npm test` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OPPO-01 | PubMed publication retrieval via MCP | integration (manual) | Manual: requires MCP server running | N/A (MCP interaction is agent-level) |
| OPPO-02 | Semantic Scholar/OpenAlex retrieval via MCP | integration (manual) | Manual: requires MCP server running | N/A (MCP interaction is agent-level) |
| OPPO-03 | arXiv preprint retrieval via MCP | integration (manual) | Manual: requires MCP server running | N/A (MCP interaction is agent-level) |
| OPPO-04 | ORCID public profile retrieval | integration | `npx vitest run src/opponent/orcid.test.ts -x` | Wave 0 |
| OPPO-05 | Research theme extraction | manual-only | Manual: requires LLM synthesis | N/A (LLM analysis) |
| OPPO-06 | Methodology identification | manual-only | Manual: requires LLM synthesis | N/A (LLM analysis) |
| OPPO-07 | Uncited paper detection | unit | `npx vitest run src/opponent/references.test.ts -x` | Wave 0 |
| OPPO-08 | Publication deduplication | unit | `npx vitest run src/opponent/dedup.test.ts -x` | Wave 0 |
| DOCS-04 | MCP server documentation in README | manual-only | Manual: review README content | N/A |

### Sampling Rate

- **Per task commit:** `npx vitest run src/opponent/`
- **Per wave merge:** `npm test` (full suite including config and thesis tests)
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/opponent/types.ts` -- type definitions for OpponentProfile, Publication, etc.
- [ ] `src/opponent/dedup.ts` + `src/opponent/dedup.test.ts` -- deduplication logic with unit tests
- [ ] `src/opponent/references.ts` + `src/opponent/references.test.ts` -- thesis reference matching with unit tests
- [ ] `src/opponent/writer.ts` + `src/opponent/writer.test.ts` -- profile output writer with unit tests
- [ ] `.claude/agents/` directory -- does not exist yet, needs creation

## Sources

### Primary (HIGH confidence)
- [Academix MCP GitHub](https://github.com/xingyulu23/Academix) -- 8 tools across 5 databases, installation via `uv tool install academix`, env vars for API keys
- [@cyanheads/pubmed-mcp-server npm](https://www.npmjs.com/package/@cyanheads/pubmed-mcp-server) -- 7 PubMed tools, npx installation, NCBI API key for rate limits
- [ORCID Public API](https://pub.orcid.org/v3.0/) -- Verified unauthenticated access returns works, employment, bio data (tested with ORCID 0000-0002-1825-0097)
- [Semantic Scholar API docs](https://api.semanticscholar.org/api-docs/) -- Author search, paper search, paper details endpoints with field selection
- [OpenAlex API docs](https://docs.openalex.org/) -- Author search, works filter by author.orcid, API key required since Feb 2025

### Secondary (MEDIUM confidence)
- [Rule-based deduplication of article records from bibliographic databases (PMC3893659)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3893659/) -- DOI primary, title+author+year secondary dedup strategy
- [Evidence-based literature review: De-duplication (PMC10789108)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10789108/) -- Multi-field matching with normalization best practices
- [ORCID API tutorial](https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/) -- Authentication options, endpoint structure

### Tertiary (LOW confidence)
- Academix `uvx` reliability for `.mcp.json` -- Not verified in practice; the command pattern should work but needs testing
- Semantic Scholar rate limits with Academix -- Whether Academix surfaces 429 errors or retries internally is not documented

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- MCP servers are well-documented, actively maintained, and recommended by project architecture docs
- Architecture: HIGH -- Follows established project patterns (dual output, file-based communication, discriminated unions, subagent spawning)
- Pitfalls: HIGH -- Based on published systematic review deduplication research and direct API testing
- Deduplication algorithm: MEDIUM -- Recommended approach (DOI primary, Jaccard title similarity secondary) is well-established in literature but the exact threshold (0.85) may need tuning
- MCP configuration: MEDIUM -- `uvx` and `npx` patterns are standard but the specific environment variable passthrough behavior needs testing

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable domain; MCP server versions may update)
