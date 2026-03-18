---
phase: 8
slug: dynamic-agents
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-18
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | `vitest.config.ts` (exists) |
| **Quick run command** | `npx vitest run src/dynamic-agents/` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/dynamic-agents/`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 08-01-01 | 01 | 1 | DYNA-01 | unit | `npx vitest run src/dynamic-agents/types.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-02 | 01 | 1 | DYNA-01 | unit | `npx vitest run src/dynamic-agents/detector.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-03 | 01 | 1 | DYNA-02 | unit | `npx vitest run src/dynamic-agents/generator.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-04 | 01 | 1 | DYNA-02 | unit | `npx vitest run src/dynamic-agents/writer.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-05 | 01 | 1 | DYNA-03 | unit | `npx vitest run src/dynamic-agents/generator.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-06 | 01 | 2 | DYNA-01-03 | manual-only | Manual: requires LLM subagent execution | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/dynamic-agents/types.test.ts` — Schema validation tests for DynamicTopic, DynamicFinding, DynamicAnalysis
- [ ] `src/dynamic-agents/detector.test.ts` — Detector input gathering tests
- [ ] `src/dynamic-agents/generator.test.ts` — Prompt generation and template placeholder tests
- [ ] `src/dynamic-agents/writer.test.ts` — Writer output format and path tests

*Test stubs created during Wave 0 of plan execution.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Coordinator agent detects, generates, and executes dynamic agents end-to-end | DYNA-01, DYNA-02, DYNA-03 | Requires LLM subagent execution via context:fork | Run `/defence-prep:prepare` with a parsed thesis and verify `.defence/analysis/dynamic/results/` contains topic-specific analysis files |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
