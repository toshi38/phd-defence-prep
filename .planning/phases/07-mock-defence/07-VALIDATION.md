---
phase: 7
slug: mock-defence
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 7 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 07-01-01 | 01 | 1 | MOCK-01 | unit | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-01-02 | 01 | 1 | MOCK-02 | unit | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-01-03 | 01 | 1 | MOCK-03 | unit | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-01-04 | 01 | 1 | MOCK-04 | unit | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-02-01 | 02 | 2 | MOCK-05 | integration | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-02-02 | 02 | 2 | MOCK-06 | integration | `npx vitest run src/mock-defence` | ❌ W0 | ⬜ pending |
| 07-02-03 | 02 | 2 | DOCS-02 | manual | N/A | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/mock-defence/types.test.ts` — stubs for session state types and schema validation
- [ ] `src/mock-defence/session.test.ts` — stubs for session creation, save, load, resume
- [ ] `src/mock-defence/evaluation.test.ts` — stubs for answer evaluation formatting
- [ ] `src/mock-defence/output.test.ts` — stubs for transcript, summary, report card generation

*Existing vitest infrastructure covers framework installation.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Interactive Q&A loop via skill prompt | MOCK-01 | Skill prompt is executed by Claude, not testable in unit tests | Run `/mock-defence`, verify questions presented one at a time |
| Opponent-calibrated questioning style | MOCK-03 | LLM output quality requires human assessment | Run mock defence, verify questions reference opponent research themes |
| README completeness | DOCS-02 | Documentation review requires human judgment | Read README, verify all commands documented with examples |

*Interactive skill prompt behavior is verified via manual UAT.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
