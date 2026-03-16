---
phase: 2
slug: thesis-parsing
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^3.0.0 |
| **Config file** | `vitest.config.ts` (exists, globals: true) |
| **Quick run command** | `npx vitest run src/thesis/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/thesis/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 0 | THES-01 | unit | `npx vitest run src/thesis/pdf/extractor.test.ts -t "extracts text"` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 0 | THES-02 | unit | `npx vitest run src/thesis/markdown/extractor.test.ts -t "parses markdown"` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 0 | THES-03 | unit | `npx vitest run src/thesis/pdf/structure.test.ts -t "detects headings"` | ❌ W0 | ⬜ pending |
| 02-01-04 | 01 | 0 | THES-04 | integration | `npx vitest run src/thesis/pdf/extractor.test.ts -t "academic features"` | ❌ W0 | ⬜ pending |
| 02-01-05 | 01 | 0 | THES-05 | integration | `npx vitest run src/thesis/chunker.test.ts -t "chunks sections"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/thesis/pdf/extractor.test.ts` — stubs for THES-01, THES-04
- [ ] `src/thesis/markdown/extractor.test.ts` — stubs for THES-02
- [ ] `src/thesis/pdf/structure.test.ts` — stubs for THES-03
- [ ] `src/thesis/chunker.test.ts` — stubs for THES-05
- [ ] `src/thesis/parser.test.ts` — stubs for format detection and dispatch
- [ ] `test/fixtures/sample.pdf` — small test PDF with headings, a table, a footnote, and an image
- [ ] `test/fixtures/sample.md` — small test markdown with heading hierarchy
- [ ] Framework install: `npm install unpdf unified remark-parse remark-stringify remark-gfm sharp unist-util-visit && npm install -D @types/mdast`

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PDF column ordering produces readable text | THES-04 | Column detection heuristics need human judgment on correctness | Provide a two-column thesis PDF, verify output reads in correct order |
| Image extraction quality | THES-04 | Extracted image visual quality needs human inspection | Check `.defence/thesis/images/` files are readable and match source |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
