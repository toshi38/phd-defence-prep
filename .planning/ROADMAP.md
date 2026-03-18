# Roadmap: PhD Defence Prep

## Overview

This roadmap delivers a multi-agent system that predicts an opponent's most likely PhD defence questions by mapping the intersection between their research expertise and the candidate's thesis. The build progresses from configuration and data foundations (config, thesis parsing, opponent research), through analysis and synthesis (thesis analysis, question prediction), to interactive preparation (mock defence) and system polish (orchestration pipeline, dynamic agents). Documentation is built incrementally with each phase rather than as a separate effort.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation & Configuration** - Project structure, config system with guided setup, compatibility scaffolding, and initial documentation (setup instructions, example configs) (completed 2026-03-16)
- [ ] **Phase 2: Thesis Parsing** - Parse PDF and markdown theses into section-level chunks for downstream analysis
- [ ] **Phase 3: Opponent Research** - Retrieve and synthesize opponent's publications, themes, and methodologies from academic APIs, with MCP server documentation
- [ ] **Phase 4: Thesis Analysis** - Four parallel analysis agents identify methodology gaps, literature gaps, logical weaknesses, and opponent-thesis overlap
- [ ] **Phase 5: Question Prediction** - Generate opponent-specific predicted questions with preparation talking points and separate suggested responses
- [ ] **Phase 6: Orchestration Pipeline** - Coordinate all sub-agents into a single automated pipeline with persistence and progress reporting
- [ ] **Phase 7: Mock Defence** - Interactive Q&A sessions where the system plays examiner, evaluates answers, and provides session summaries; completes user-facing action documentation
- [x] **Phase 8: Dynamic Agents** - Generate specialized analysis agents based on discovered thesis topics and methods

## Phase Details

### Phase 1: Foundation & Configuration
**Goal**: Users can configure their defence preparation and the system validates and scaffolds everything needed to begin, with documentation a new user can follow
**Depends on**: Nothing (first phase)
**Requirements**: CONF-01, CONF-02, CONF-03, CONF-04, CONF-05, CONF-06, COMP-01, COMP-02, COMP-03, DOCS-01, DOCS-03
**Success Criteria** (what must be TRUE):
  1. User can create a config file specifying opponent details, thesis path, and optional API credentials, and the system validates it with clear error messages
  2. Non-technical user can run a guided setup that walks them through config creation via conversational Q&A
  3. System creates and manages a `.defence/` output directory with the expected structure
  4. System works in both Claude Code and Open Code CLI environments
  5. All user interactions are available via slash commands (`/prepare`, `/mock-defence`, `/setup`, `/status`)
  6. README includes step-by-step setup instructions and example config files with inline comments that a first-time user can follow
**Plans**: 3 plans

Plans:
- [ ] 01-01-PLAN.md — Project initialization, config schema (zod), YAML loader, defaults, and test suite
- [ ] 01-02-PLAN.md — Claude Code plugin structure, all 5 slash commands, OpenCode compatibility skills, CLAUDE.md
- [ ] 01-03-PLAN.md — README with setup instructions and annotated example config file

### Phase 2: Thesis Parsing
**Goal**: Users can feed their thesis (PDF or markdown) into the system and get structured, section-level content ready for analysis
**Depends on**: Phase 1
**Requirements**: THES-01, THES-02, THES-03, THES-04, THES-05
**Success Criteria** (what must be TRUE):
  1. User provides a PDF thesis and the system extracts readable text including handling of columns, footnotes, and captions
  2. User provides a markdown thesis and the system extracts text content preserving structure
  3. System outputs chapter/section structure that maps to the original thesis organization
  4. System chunks the thesis into section-level segments stored in `.defence/thesis/` for focused analysis
  5. README documents how to provide a thesis and what parsed output to expect
**Plans**: 3 plans

Plans:
- [ ] 02-01-PLAN.md — Install dependencies, shared types contract, test fixtures, and markdown parser
- [ ] 02-02-PLAN.md — PDF text extraction, heading detection, image extraction, and table detection
- [ ] 02-03-PLAN.md — Chunker, output writer (JSON + markdown + TOC + references), format detection entry point, status update, and README update

### Phase 3: Opponent Research
**Goal**: Users get a comprehensive, verified profile of their opponent's research without fabricated citations, with documentation covering MCP server setup
**Depends on**: Phase 1
**Requirements**: OPPO-01, OPPO-02, OPPO-03, OPPO-04, OPPO-05, OPPO-06, OPPO-07, OPPO-08, DOCS-04
**Success Criteria** (what must be TRUE):
  1. System retrieves opponent publications from PubMed (when credentials provided), Semantic Scholar/OpenAlex, arXiv, and ORCID with every publication backed by a verified identifier (DOI/PMID)
  2. System produces an opponent profile summarizing research themes, focus areas, and preferred methodologies
  3. System identifies opponent publications relevant to the thesis that are NOT cited in the thesis
  4. System deduplicates publications found across multiple sources into a single clean list
  5. README documents how to add optional MCP servers including PubMed credentials and field-specific data sources
**Plans**: 3 plans

Plans:
- [ ] 03-01-PLAN.md — Types contract, publication deduplication (DOI + fuzzy title matching), and thesis reference matching for uncited paper detection
- [ ] 03-02-PLAN.md — ORCID public API client, opponent profile writer (markdown + JSON dual output), slug utility, and barrel exports
- [ ] 03-03-PLAN.md — MCP server configuration (.mcp.json), opponent researcher subagent prompt, and README MCP documentation section

### Phase 4: Thesis Analysis
**Goal**: Users receive structured critiques of their thesis from four complementary analytical perspectives, highlighting areas an opponent would probe
**Depends on**: Phase 2, Phase 3
**Requirements**: ANAL-01, ANAL-02, ANAL-03, ANAL-04
**Success Criteria** (what must be TRUE):
  1. Methodology critique identifies specific statistical issues, missing controls, sample size concerns, and design gaps per thesis section
  2. Literature gap analysis identifies uncited important papers, outdated references, and specifically flags missing opponent citations
  3. Logical weakness analysis identifies unsupported claims, weak conclusions, and assumption gaps with specific thesis references
  4. Overlap mapping shows which opponent research themes intersect with which thesis chapters, highlighting the highest-risk intersection areas
  5. README documents the analysis agents and how to interpret their output
**Plans**: 2 plans

Plans:
- [ ] 04-01-PLAN.md — Analysis type schemas (zod), shared types (BaseFinding, Severity, Confidence), per-type schemas (methodology, literature, logic, overlap), dual-output writer with tests, and barrel exports
- [ ] 04-02-PLAN.md — Four analysis subagent prompts (methodology-analyst, literature-analyst, logic-analyst, overlap-analyst) and README analysis documentation

### Phase 5: Question Prediction
**Goal**: Users receive a prioritized list of opponent-specific predicted questions with preparation materials, plus a separate responses document they can consult when stuck
**Depends on**: Phase 4
**Requirements**: QUES-01, QUES-02, QUES-03, QUES-04, QUES-05
**Success Criteria** (what must be TRUE):
  1. Predicted questions are specific to the thesis content and opponent expertise -- not generic defence questions -- with each question citing a specific opponent publication and/or thesis section
  2. Each question is categorized (methodology, literature, contribution, limitations, future work) and includes preparation talking points
  3. A separate suggested responses document exists that the candidate can choose to consult without spoiling their initial preparation
  4. Questions are prioritized by likelihood based on overlap strength and weakness severity
  5. README documents the question prediction output format and how to use the preparation materials
**Plans**: 2 plans

Plans:
- [ ] 05-01-PLAN.md — Question prediction type schemas (zod), dual-document writer (questions + responses), markdown formatters, tests, and barrel exports
- [ ] 05-02-PLAN.md — Question predictor subagent prompt and README question prediction documentation

### Phase 6: Orchestration Pipeline
**Goal**: Users can run a single command that executes the entire preparation pipeline end-to-end, picking up where it left off between runs
**Depends on**: Phase 2, Phase 3, Phase 4, Phase 5
**Requirements**: ORCH-01, ORCH-02, ORCH-03, ORCH-04
**Success Criteria** (what must be TRUE):
  1. User runs `/prepare` and the orchestrator coordinates all sub-agents through the full pipeline (parsing, research, analysis, synthesis) without manual intervention
  2. Orchestrator detects what data is already available and only fetches/processes what is missing
  3. Research results and intermediate outputs persist between runs so the system builds incrementally
  4. User sees progress and status reporting during pipeline execution
  5. README documents how to run the preparation pipeline and check status
**Plans**: 2 plans

Plans:
- [ ] 06-01-PLAN.md — Pipeline status checker module (readPipelineStatus, file-existence detection, dependency-order stage computation) with TDD
- [ ] 06-02-PLAN.md — Orchestrator skill prompt (Claude Code + OpenCode) dispatching sub-agents in dependency order, and README pipeline documentation

### Phase 7: Mock Defence
**Goal**: Users can practice their defence in an interactive session where the system acts as an examiner calibrated to the opponent's profile, completing user-facing action documentation
**Depends on**: Phase 5
**Requirements**: MOCK-01, MOCK-02, MOCK-03, MOCK-04, MOCK-05, MOCK-06, DOCS-02
**Success Criteria** (what must be TRUE):
  1. User starts a mock defence via `/mock-defence` and receives predicted questions one at a time, answering in free-form text
  2. System evaluates each answer for completeness, accuracy, specificity, and self-awareness, providing actionable feedback
  3. System generates follow-up questions when answers are incomplete or raise new threads, and calibrates questioning style to the opponent's research profile
  4. After the session, user receives a summary identifying strong areas, weak areas, and recommended study focus
  5. README documents every user-facing action (configure, run prep, mock defence, check status) with examples -- completing the full user guide
**Plans**: 2 plans

Plans:
- [ ] 07-01-PLAN.md — Session types (zod schemas), session state management (create, find, save), output writers (transcript, summary, report card, progress), barrel exports, and tests
- [ ] 07-02-PLAN.md — Mock defence skill prompt (Claude Code + OpenCode) with examiner persona, evaluation rubric, resume support, and README mock defence documentation

### Phase 8: Dynamic Agents
**Goal**: System automatically creates specialized analysis agents tuned to the specific topics and methods discovered in the candidate's thesis
**Depends on**: Phase 2, Phase 4
**Requirements**: DYNA-01, DYNA-02, DYNA-03
**Success Criteria** (what must be TRUE):
  1. System reads thesis content and identifies key topics/methods that would benefit from specialized analysis beyond the base agents
  2. System generates specialized sub-agent prompts tailored to discovered thesis topics that produce deeper, topic-specific critiques
  3. Base/template agents exist for common defence patterns (methodology, literature, theory) that serve as starting points for specialization
  4. README documents how dynamic agents work and how their output integrates with the analysis
**Plans**: 2 plans

Plans:
- [x] 08-01-PLAN.md — Dynamic agent TypeScript module: zod schemas (DynamicTopic, DynamicFinding, DynamicAnalysis), topic detector, template-based prompt generator, output writer, three base templates, barrel exports, and tests
- [x] 08-02-PLAN.md — Dynamic agent coordinator prompt (detect-generate-execute cycle via context:fork) and README dynamic agents documentation

## Progress

**Execution Order:**
Phases execute in numeric order. Phases 2 and 3 can run in parallel (both depend only on Phase 1).

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Configuration | 3/3 | Complete   | 2026-03-16 |
| 2. Thesis Parsing | 0/3 | Not started | - |
| 3. Opponent Research | 0/3 | Not started | - |
| 4. Thesis Analysis | 0/2 | Not started | - |
| 5. Question Prediction | 0/2 | Not started | - |
| 6. Orchestration Pipeline | 0/2 | Not started | - |
| 7. Mock Defence | 0/2 | Not started | - |
| 8. Dynamic Agents | 2/2 | Complete | 2026-03-18 |
