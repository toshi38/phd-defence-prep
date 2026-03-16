---
phase: 1
slug: foundation-configuration
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^3.x |
| **Config file** | vitest.config.ts (none yet — Wave 0 installs) |
| **Quick run command** | `npx vitest run src/config/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/config/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 0 | CONF-01, CONF-02, CONF-03 | unit | `npx vitest run src/config/schema.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 0 | CONF-04 | unit | `npx vitest run src/config/validation.test.ts` | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 0 | CONF-06 | unit | `npx vitest run src/config/directory.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 1 | CONF-01 | unit | `npx vitest run src/config/schema.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 1 | CONF-02 | unit | `npx vitest run src/config/schema.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 1 | CONF-03 | unit | `npx vitest run src/config/schema.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-04 | 02 | 1 | CONF-04 | unit | `npx vitest run src/config/validation.test.ts` | ❌ W0 | ⬜ pending |
| 01-02-05 | 02 | 1 | CONF-06 | unit | `npx vitest run src/config/directory.test.ts` | ❌ W0 | ⬜ pending |
| 01-03-01 | 03 | 2 | CONF-05 | manual-only | Manual: invoke /defence-prep:setup | N/A | ⬜ pending |
| 01-03-02 | 03 | 2 | COMP-01 | smoke | Manual: run `claude --plugin-dir .` | N/A | ⬜ pending |
| 01-03-03 | 03 | 2 | COMP-02 | smoke | Manual: run `opencode` | N/A | ⬜ pending |
| 01-03-04 | 03 | 2 | COMP-03 | smoke | Manual: verify /help shows 5 skills | N/A | ⬜ pending |
| 01-03-05 | 03 | 2 | DOCS-01 | manual-only | Manual: follow README steps | N/A | ⬜ pending |
| 01-03-06 | 03 | 2 | DOCS-03 | manual-only | Manual: copy example config | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` — Vitest configuration file
- [ ] `src/config/schema.test.ts` — Tests for zod schema (CONF-01, CONF-02, CONF-03)
- [ ] `src/config/validation.test.ts` — Tests for validation error formatting (CONF-04)
- [ ] `src/config/directory.test.ts` — Tests for .defence/ directory creation (CONF-06)
- [ ] `npm install -D vitest` — Framework install
- [ ] `package.json` — Project package.json with test scripts

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Guided setup creates valid config | CONF-05 | Interactive skill requires user prompts | Invoke /defence-prep:setup, provide test data, verify defence-config.yaml is valid |
| Works in Claude Code | COMP-01 | Requires Claude Code CLI runtime | Run `claude --plugin-dir .`, invoke /defence-prep:status |
| Works in OpenCode | COMP-02 | Requires OpenCode CLI runtime | Run `opencode`, invoke /defence-prep-setup |
| All interactions via slash commands | COMP-03 | Requires CLI runtime to verify /help | Run `claude --plugin-dir .`, check /help shows 5 skills |
| README has setup instructions | DOCS-01 | Documentation review is subjective | Follow README steps on a clean clone |
| README has example config | DOCS-03 | Documentation review requires human | Copy example config from README, run /defence-prep:validate |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
