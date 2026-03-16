---
phase: 4
slug: thesis-analysis
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | `vitest.config.ts` (exists, globals: true) |
| **Quick run command** | `npx vitest run src/analysis/` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/analysis/`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | ANAL-01-04 | unit | `npx vitest run src/analysis/writer.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | ANAL-01-04 | unit | `npx vitest run src/analysis/types.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 2 | ANAL-01 | manual-only | Manual: requires LLM subagent execution | N/A | ⬜ pending |
| 04-02-02 | 02 | 2 | ANAL-02 | manual-only | Manual: requires LLM subagent execution | N/A | ⬜ pending |
| 04-02-03 | 02 | 2 | ANAL-03 | manual-only | Manual: requires LLM subagent execution | N/A | ⬜ pending |
| 04-02-04 | 02 | 2 | ANAL-04 | manual-only | Manual: requires LLM subagent execution | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/analysis/types.ts` — shared type definitions (AnalysisMetadata, BaseFinding, Severity, Confidence)
- [ ] `src/analysis/methodology.ts` — MethodologyFinding type and schema
- [ ] `src/analysis/literature.ts` — LiteratureFinding type and schema
- [ ] `src/analysis/logic.ts` — LogicFinding type and schema
- [ ] `src/analysis/overlap.ts` — OverlapAnalysis type and schema
- [ ] `src/analysis/writer.ts` + `src/analysis/writer.test.ts` — dual-output writer with unit tests
- [ ] `src/analysis/index.ts` — barrel exports

*Wave 0 test stubs must exist before Wave 1 execution begins.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Methodology critique produces section-referenced findings | ANAL-01 | Requires LLM subagent to analyze actual thesis content | Run methodology-analyst agent, verify output JSON contains findings with valid sectionIds, quotes, and severity ratings |
| Literature gap identifies uncited papers and opponent citations | ANAL-02 | Requires LLM subagent to cross-reference thesis with opponent profile | Run literature-analyst agent, verify findings include gapType and relatedPublication fields |
| Logical weakness identifies unsupported claims | ANAL-03 | Requires LLM subagent to evaluate argumentation | Run logic-analyst agent, verify findings include claimText and weaknessType fields |
| Overlap mapping produces theme-chapter matrix | ANAL-04 | Requires LLM subagent to compare opponent themes with thesis sections | Run overlap-analyst agent, verify output contains themeChapterMatrix with overlapStrength ratings and highRiskAreas ranked |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
