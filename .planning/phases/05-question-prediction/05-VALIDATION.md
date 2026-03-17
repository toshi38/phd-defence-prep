---
phase: 5
slug: question-prediction
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | `vitest.config.ts` (exists, globals: true) |
| **Quick run command** | `npx vitest run src/questions/` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/questions/`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | QUES-02, QUES-03, QUES-05 | unit | `npx vitest run src/questions/types.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | QUES-04 | unit | `npx vitest run src/questions/writer.test.ts -x` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 2 | QUES-01 | manual-only | Manual: verify question specificity via LLM output | N/A | ⬜ pending |
| 05-02-02 | 02 | 2 | QUES-05 | unit | `npx vitest run src/questions/types.test.ts -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/questions/types.test.ts` — Schema validation tests for PredictedQuestion, SuggestedResponse, QuestionPredictionOutput, SuggestedResponsesOutput
- [ ] `src/questions/writer.test.ts` — Writer tests: dual file creation, content separation (questions vs responses), status.json update

*Existing infrastructure covers test framework setup.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Questions are specific to thesis content and opponent expertise, not generic | QUES-01 | Requires LLM subagent execution; specificity is a judgment call on output quality | Run question-predictor agent, inspect predicted-questions.md: every question must reference specific thesis sections and opponent publications |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
