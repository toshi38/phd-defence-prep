---
phase: 6
slug: orchestration-pipeline
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 3.0+ |
| **Config file** | `vitest.config.ts` (exists) |
| **Quick run command** | `npx vitest run src/pipeline/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/pipeline/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | ORCH-02 | unit | `npx vitest run src/pipeline/status.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | ORCH-02 | unit | `npx vitest run src/pipeline/status.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-01-03 | 01 | 1 | ORCH-03 | unit | `npx vitest run src/pipeline/status.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 2 | ORCH-01 | manual-only | N/A | N/A | ⬜ pending |
| 06-02-02 | 02 | 2 | ORCH-04 | manual-only | N/A | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/pipeline/status.ts` — PipelineStatus type, readPipelineStatus(), computePendingStages()
- [ ] `src/pipeline/status.test.ts` — tests for status detection with various status.json states
- [ ] `src/pipeline/index.ts` — barrel exports

*Existing infrastructure covers test framework (vitest) and config loading.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Orchestrator coordinates sub-agents through full pipeline | ORCH-01 | Requires LLM agent runtime (context:fork) — cannot unit test agent dispatch | Run `/defence-prep:prepare` with a real config and verify all stages execute in order |
| Progress/status reporting during execution | ORCH-04 | Requires interactive CLI session — output formatting is visual | Run `/defence-prep:prepare` and verify stage-by-stage progress updates appear in terminal |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
