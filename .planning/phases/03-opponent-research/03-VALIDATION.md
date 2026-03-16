---
phase: 3
slug: opponent-research
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | `vitest.config.ts` (exists, minimal config with globals: true) |
| **Quick run command** | `npx vitest run src/opponent/` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/opponent/`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | OPPO-08 | unit | `npx vitest run src/opponent/dedup.test.ts` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | OPPO-07 | unit | `npx vitest run src/opponent/references.test.ts` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | OPPO-04 | integration | `npx vitest run src/opponent/orcid.test.ts` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 2 | OPPO-01 | manual | Manual: requires MCP server running | N/A | ⬜ pending |
| 03-02-02 | 02 | 2 | OPPO-02 | manual | Manual: requires MCP server running | N/A | ⬜ pending |
| 03-02-03 | 02 | 2 | OPPO-03 | manual | Manual: requires MCP server running | N/A | ⬜ pending |
| 03-03-01 | 03 | 3 | OPPO-05 | manual | Manual: requires LLM synthesis | N/A | ⬜ pending |
| 03-03-02 | 03 | 3 | OPPO-06 | manual | Manual: requires LLM synthesis | N/A | ⬜ pending |
| 03-03-03 | 03 | 3 | DOCS-04 | manual | Manual: review README content | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/opponent/types.ts` — type definitions for OpponentProfile, Publication, etc.
- [ ] `src/opponent/dedup.ts` + `src/opponent/dedup.test.ts` — deduplication logic with unit tests
- [ ] `src/opponent/references.ts` + `src/opponent/references.test.ts` — thesis reference matching with unit tests
- [ ] `src/opponent/writer.ts` + `src/opponent/writer.test.ts` — profile output writer with unit tests
- [ ] `src/opponent/orcid.ts` + `src/opponent/orcid.test.ts` — ORCID API client with integration tests
- [ ] `.claude/agents/` directory — does not exist yet, needs creation

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PubMed retrieval via MCP | OPPO-01 | Requires live MCP server and PubMed credentials | Start PubMed MCP server, run agent with test opponent, verify publications returned with PMIDs |
| Semantic Scholar/OpenAlex retrieval via MCP | OPPO-02 | Requires live MCP server | Start Academix MCP server, run agent with test opponent, verify publications returned with DOIs |
| arXiv retrieval via MCP | OPPO-03 | Requires live MCP server | Start Academix MCP server, run agent with test opponent, verify preprints returned with arXiv IDs |
| Research theme extraction | OPPO-05 | Requires LLM synthesis | Run full pipeline, verify opponent profile contains research themes section with coherent themes |
| Methodology identification | OPPO-06 | Requires LLM synthesis | Run full pipeline, verify opponent profile contains methodology section |
| MCP server documentation | DOCS-04 | Content review | Verify README contains MCP server setup section with PubMed credentials instructions |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
