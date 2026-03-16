---
phase: 03-opponent-research
verified: 2026-03-16T21:05:00Z
status: passed
score: 11/11 must-haves verified
re_verification: false
---

# Phase 3: Opponent Research Verification Report

**Phase Goal:** Build opponent research module — types, ORCID client, deduplication, reference matching, profile writer, subagent prompt, MCP config
**Verified:** 2026-03-16T21:05:00Z
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | Publications from multiple sources are deduplicated into a single clean list using DOI exact match and fuzzy title+author+year matching | VERIFIED | `dedup.ts` implements two-stage deduplication; 16 unit tests pass covering DOI match, Jaccard similarity >= 0.85, author/year guards |
| 2  | Opponent publications relevant to the thesis that are NOT cited are detected via DOI/PMID exact match and fuzzy title+author matching against thesis references | VERIFIED | `references.ts` implements three-stage citation detection; 15+ unit tests pass covering DOI, PMID, and fuzzy match cases |
| 3  | Type contracts exist for OpponentProfile, Publication, DeduplicationResult, and all related types | VERIFIED | `types.ts` exports all 7 required types: `Publication`, `DataSource`, `OpponentProfile`, `ResearchTheme`, `RelevantPaper`, `UncitedPaper`, `DeduplicationResult` |
| 4  | System retrieves opponent's public profile from ORCID including name, bio, current positions, and works list | VERIFIED | `orcid.ts` fetches `pub.orcid.org/v3.0/{orcid}/record` with `Accept: application/json`; `parseOrcidResponse` extracts all required fields; 14 unit tests pass including 404 and network error handling |
| 5  | System writes a comprehensive opponent-profile.md with all 7 required sections | VERIFIED | `writer.ts` `formatProfileMarkdown` produces Bio, Research Themes, Methodological Preferences, Thesis-Relevant Publications, Uncited Relevant Papers, Full Publication List, Data Sources sections; 18 unit tests confirm each section |
| 6  | System writes a companion opponent-profile.json | VERIFIED | `writeOpponentProfile` writes `JSON.stringify(profile, null, 2)` to `opponent-profile.json`; test confirms exact call |
| 7  | Profile structure supports research themes and methodological preferences | VERIFIED | `OpponentProfile` interface contains `researchThemes: ResearchTheme[]` and `methodologicalPreferences: string[]`; writer formats both sections |
| 8  | MCP servers for PubMed and Academix are configured in .mcp.json so the subagent can discover and use them | VERIFIED | `.mcp.json` contains `mcpServers` with `academix` (uvx) and `pubmed` (npx, `@cyanheads/pubmed-mcp-server@latest`) entries with correct env var substitution |
| 9  | A subagent prompt exists that instructs the opponent researcher to query all sources, deduplicate, identify themes, detect uncited papers, and write the profile | VERIFIED | `.claude/agents/opponent-researcher.md` is 274 lines; covers 7-step workflow including MCP tool discovery, parallel querying, dedup, two-tier theme extraction, uncited detection, and profile writing |
| 10 | README documents how to add optional MCP servers with a concrete worked example | VERIFIED | `README.md` contains `## MCP Servers (Optional)` section with pre-configured servers table, setup instructions, `### Adding Custom MCP Servers` with chemistry-db example |
| 11 | Barrel index.ts re-exports entire opponent module for downstream consumers | VERIFIED | `index.ts` exports all 14 symbols (7 types + 7 functions) from 6 submodules |

**Score:** 11/11 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/opponent/types.ts` | All 7 type definitions | VERIFIED | Exports `Publication`, `DataSource`, `OpponentProfile`, `ResearchTheme`, `RelevantPaper`, `UncitedPaper`, `DeduplicationResult` — matches plan spec exactly |
| `src/opponent/dedup.ts` | Deduplication logic | VERIFIED | Exports `deduplicatePublications`, `normalizeTitle`, `titleSimilarity`, `TITLE_SIMILARITY_THRESHOLD`; imports from `./types.js` |
| `src/opponent/dedup.test.ts` | Unit tests | VERIFIED | 207 lines; `describe("deduplicatePublications", ...)` block; 16 tests |
| `src/opponent/references.ts` | Reference matching | VERIFIED | Exports `extractDoisFromReferences`, `extractPmidsFromReferences`, `parseFuzzyReference`, `findUncitedPapers`; imports from `./dedup.js` and `./types.js` |
| `src/opponent/references.test.ts` | Unit tests | VERIFIED | 186 lines; 3 describe blocks covering extraction, parsing, and citation detection; 15+ tests |
| `src/opponent/orcid.ts` | ORCID API client | VERIFIED | Exports `fetchOrcidProfile`, `parseOrcidResponse`, `OrcidData`; contains `pub.orcid.org/v3.0/` URL and `Accept: application/json` header |
| `src/opponent/orcid.test.ts` | Unit tests | VERIFIED | 337 lines; `describe("parseOrcidResponse")` and `describe("fetchOrcidProfile")`; 14 tests including fetch mocking |
| `src/opponent/writer.ts` | Profile writer | VERIFIED | Exports `writeOpponentProfile`, `formatProfileMarkdown`; imports `OpponentProfile` from `./types.js` and `DEFENCE_DIR` from `../config/defaults.js`; uses `mkdirSync` + `writeFileSync` |
| `src/opponent/writer.test.ts` | Unit tests | VERIFIED | 285 lines; `describe("formatProfileMarkdown")` and `describe("writeOpponentProfile")`; 18 tests using `vi.mock("fs")` |
| `src/opponent/slug.ts` | Slug utility | VERIFIED | Exports `opponentSlug`; implements lowercase, non-word strip, space-to-hyphen, collapse, truncate-to-60 |
| `src/opponent/index.ts` | Barrel exports | VERIFIED | Re-exports from all 6 submodules (types, dedup, references, orcid, slug, writer) |
| `.mcp.json` | MCP server config | VERIFIED | Valid JSON; `mcpServers.academix` uses `uvx`; `mcpServers.pubmed` uses `npx` with `@cyanheads/pubmed-mcp-server@latest`; both use `${VAR}` env var substitution |
| `.claude/agents/opponent-researcher.md` | Subagent prompt | VERIFIED | 274 lines (>50 minimum); references all TypeScript modules; covers complete 7-step workflow |
| `README.md` | MCP documentation | VERIFIED | Contains `## MCP Servers (Optional)`, `### Adding Custom MCP Servers`, chemistry-db example, `NCBI_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `uv tool install academix`; section positioned between "API Keys (Optional)" and "Development" |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/opponent/dedup.ts` | `src/opponent/types.ts` | `import type { Publication, DeduplicationResult } from "./types.js"` | WIRED | Line 1 of dedup.ts confirms import |
| `src/opponent/references.ts` | `src/opponent/types.ts` | `import type { Publication } from "./types.js"` | WIRED | Line 6 of references.ts confirms import |
| `src/opponent/references.ts` | `src/opponent/dedup.ts` | `import { normalizeTitle, titleSimilarity, TITLE_SIMILARITY_THRESHOLD } from "./dedup.js"` | WIRED | Lines 1-5 of references.ts confirm import; utilities used in `findUncitedPapers` |
| `src/opponent/orcid.ts` | `https://pub.orcid.org/v3.0/` | `fetch()` GET with `Accept: application/json` | WIRED | Line 160: `const url = \`https://pub.orcid.org/v3.0/${orcid}/record\``; line 163-165 confirms fetch with Accept header |
| `src/opponent/writer.ts` | `src/opponent/types.ts` | `import type { OpponentProfile, ... } from "./types.js"` | WIRED | Lines 9-14 of writer.ts confirm import of `OpponentProfile`, `Publication`, `RelevantPaper`, `UncitedPaper` |
| `src/opponent/writer.ts` | `.defence/opponent/{slug}/` | `writeFileSync` for `opponent-profile.md` and `opponent-profile.json` | WIRED | Lines 266-269 write both files; path uses `join(basePath, DEFENCE_DIR, "opponent", profile.slug)` |
| `.claude/agents/opponent-researcher.md` | `src/opponent/dedup.ts` | Agent instructions reference `deduplicatePublications` | WIRED | Multiple references including Module Reference table on line 266 |
| `.claude/agents/opponent-researcher.md` | `src/opponent/writer.ts` | Agent instructions reference `writeOpponentProfile` | WIRED | Line 204 and Module Reference table |
| `.claude/agents/opponent-researcher.md` | `src/opponent/references.ts` | Agent instructions reference `findUncitedPapers` | WIRED | Line 147 and Module Reference table |
| `.claude/agents/opponent-researcher.md` | `.mcp.json` | Agent references MCP tools discovered at runtime | WIRED | Line 274: "The MCP servers are configured in `.mcp.json` at the project root." |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| OPPO-01 | 03-03 | System retrieves opponent's publications from PubMed via MCP server | SATISFIED | `.mcp.json` configures `@cyanheads/pubmed-mcp-server@latest`; subagent instructs use of `pubmed_search`, `pubmed_fetch` MCP tools |
| OPPO-02 | 03-03 | System retrieves opponent's publications from Semantic Scholar / OpenAlex | SATISFIED | `.mcp.json` configures Academix MCP (covers Semantic Scholar, OpenAlex, arXiv, DBLP, CrossRef); subagent instructs `academic_search_author`, `academic_search_papers` |
| OPPO-03 | 03-03 | System retrieves opponent's preprints from arXiv | SATISFIED | Academix MCP covers arXiv; `DataSource` type includes `"arxiv"`; `Publication.arxivId` field exists |
| OPPO-04 | 03-02 | System retrieves opponent's public profile from ORCID | SATISFIED | `orcid.ts` implements `fetchOrcidProfile` using `pub.orcid.org/v3.0/` public API; 14 tests pass |
| OPPO-05 | 03-02 | System extracts opponent's research themes from publications | SATISFIED | `OpponentProfile.researchThemes: ResearchTheme[]`; writer formats Research Themes section; subagent Step 4 (Tier 1) instructs two-tier LLM theme extraction |
| OPPO-06 | 03-02 | System identifies opponent's preferred methodologies | SATISFIED | `OpponentProfile.methodologicalPreferences: string[]`; writer formats Methodological Preferences section; subagent Step 4 (Tier 1) instructs methodology identification |
| OPPO-07 | 03-01 | System detects opponent publications relevant to thesis that are NOT cited | SATISFIED | `references.ts` `findUncitedPapers` implements three-stage citation detection (DOI, PMID, fuzzy); 15+ tests pass |
| OPPO-08 | 03-01 | System deduplicates publications found across multiple sources | SATISFIED | `dedup.ts` `deduplicatePublications` implements two-stage dedup (DOI exact + Jaccard >= 0.85 + author + year); 16 tests pass |
| DOCS-04 | 03-03 | README documents how to add optional MCP servers | SATISFIED | `## MCP Servers (Optional)` section in README with pre-configured servers, setup, concrete `chemistry-db` custom example, troubleshooting |

All 9 requirement IDs across the three plans are accounted for. No orphaned requirements for Phase 3 detected.

---

### Anti-Patterns Found

None. Scan of all 11 source files in `src/opponent/` produced:
- Zero TODO/FIXME/PLACEHOLDER comments (two matches were inside doc-comment strings describing regex patterns, not action items)
- Zero empty return stubs (`return null`, `return {}`, `return []`)
- Zero console-log-only implementations
- TypeScript compilation passes with zero errors (`npx tsc --noEmit` produces no output)

---

### Human Verification Required

The following items cannot be verified programmatically and require manual testing:

#### 1. Live ORCID API Integration

**Test:** Configure a real ORCID ID in `defence-config.yaml` and run the opponent researcher subagent.
**Expected:** `fetchOrcidProfile` returns the researcher's actual name, bio, positions, and works.
**Why human:** Unit tests mock `global.fetch`; real API behaviour (rate limits, schema changes, missing fields) can only be confirmed by live invocation.

#### 2. MCP Tool Discovery at Runtime

**Test:** Start Claude Code with `.mcp.json` present and confirm the agent's Step 1 (Discover Available MCP Tools) sees `academic_search_author`, `pubmed_search`, etc.
**Expected:** The subagent lists Academix and PubMed tools; uses them in parallel in Step 2.
**Why human:** MCP server startup depends on `uvx`/`npx` being installed in the user's environment; cannot verify without running the agent.

#### 3. End-to-End Opponent Profile Generation

**Test:** Run the opponent researcher subagent with a real opponent configured (name, ORCID) and a parsed thesis in `.defence/thesis/thesis.json`.
**Expected:** `.defence/opponent/{slug}/opponent-profile.md` and `opponent-profile.json` are created with real publication data, research themes, and uncited paper analysis.
**Why human:** Requires real API responses and LLM synthesis (Step 4 theme extraction, Step 5 importance assessment); the two-tier LLM analysis produces output that cannot be verified statically.

#### 4. PubMed Graceful Degradation

**Test:** Run the subagent without `NCBI_API_KEY` set.
**Expected:** Warning "PubMed skipped: no NCBI API key configured..." is logged; profile is still generated using Academix and ORCID data.
**Why human:** Requires live MCP server startup to confirm the conditional degradation path executes correctly.

---

### Gaps Summary

No gaps found. All 11 truths verified, all 14 artifacts pass all three levels (exists, substantive, wired), all 10 key links confirmed, all 9 requirements satisfied, TypeScript compilation clean, 63/63 unit tests pass.

---

_Verified: 2026-03-16T21:05:00Z_
_Verifier: Claude (gsd-verifier)_
