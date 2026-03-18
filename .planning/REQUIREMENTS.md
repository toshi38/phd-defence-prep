# Requirements: PhD Defence Prep

**Defined:** 2026-03-16
**Core Value:** Predict the opponent's most likely questions by mapping the intersection between their research expertise and the candidate's thesis

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Configuration & Setup

- [x] **CONF-01**: User can define opponent details (name, institution, ORCID, known links) via structured YAML/JSON config
- [x] **CONF-02**: User can specify thesis file path and format in config
- [x] **CONF-03**: User can optionally provide PubMed API credentials in config
- [x] **CONF-04**: Config schema is validated with clear error messages for invalid entries
- [x] **CONF-05**: Guided setup agent walks non-technical users through config creation via conversational Q&A
- [x] **CONF-06**: System creates and manages `.defence/` output directory structure

### Thesis Parsing

- [x] **THES-01**: System can parse PDF thesis files and extract text content
- [x] **THES-02**: System can parse markdown thesis files
- [x] **THES-03**: System extracts chapter/section structure from parsed thesis
- [x] **THES-04**: System handles academic PDF features (columns, footnotes, figure captions, table captions)
- [x] **THES-05**: System chunks thesis into section-level segments to avoid context window degradation

### Opponent Research

- [x] **OPPO-01**: System retrieves opponent's publications from PubMed via MCP server (when credentials provided)
- [x] **OPPO-02**: System retrieves opponent's publications from Semantic Scholar / OpenAlex
- [x] **OPPO-03**: System retrieves opponent's preprints from arXiv
- [x] **OPPO-04**: System retrieves opponent's public profile from ORCID
- [x] **OPPO-05**: System extracts opponent's research themes and focus areas from publications
- [x] **OPPO-06**: System identifies opponent's preferred methodologies from their papers
- [x] **OPPO-07**: System detects opponent publications relevant to thesis that are NOT cited in the thesis
- [x] **OPPO-08**: System deduplicates publications found across multiple sources

### Thesis Analysis

- [x] **ANAL-01**: Methodology critique agent identifies statistical issues, missing controls, sample size concerns, and design gaps
- [x] **ANAL-02**: Literature gap agent identifies important uncited papers, outdated references, and missing opponent citations
- [x] **ANAL-03**: Logical weakness agent identifies unsupported claims, weak conclusions, and assumption gaps
- [x] **ANAL-04**: Overlap mapping agent maps opponent's research themes against thesis chapters to identify intersection areas

### Question Prediction

- [x] **QUES-01**: System generates predicted questions that are specific to the thesis content and opponent's expertise (not generic)
- [x] **QUES-02**: Each predicted question is categorized (methodology, literature, contribution, limitations, future work)
- [x] **QUES-03**: Each predicted question includes preparation talking points (key points, evidence to reference, traps to avoid)
- [x] **QUES-04**: Suggested responses are generated in a separate document (spoiler-free prep)
- [x] **QUES-05**: Questions are prioritized by likelihood based on overlap strength and weakness severity

### Mock Defence

- [ ] **MOCK-01**: User can start an interactive mock defence session via `/mock-defence` skill
- [ ] **MOCK-02**: System asks predicted questions and accepts free-form candidate answers
- [ ] **MOCK-03**: System evaluates answers for completeness, accuracy, specificity, and self-awareness
- [ ] **MOCK-04**: System generates follow-up questions when answers are incomplete or raise new threads
- [ ] **MOCK-05**: System calibrates questioning style based on opponent's research profile (examiner persona)
- [ ] **MOCK-06**: System provides session summary with strong areas, weak areas, and recommended study focus

### Orchestration

- [x] **ORCH-01**: Orchestrator agent coordinates all sub-agents and manages the full preparation pipeline
- [x] **ORCH-02**: Orchestrator detects what data is missing and fetches it on each run
- [x] **ORCH-03**: System persists research results between runs (incremental, not from scratch)
- [x] **ORCH-04**: Orchestrator provides progress/status reporting during pipeline execution

### Dynamic Agents

- [x] **DYNA-01**: System reads thesis content and identifies key topics/methods requiring specialized analysis
- [x] **DYNA-02**: System generates specialized sub-agent prompts based on discovered thesis topics
- [x] **DYNA-03**: Base/template agents exist for common defence patterns (methodology, literature, theory)

### Documentation

- [x] **DOCS-01**: README includes clear step-by-step setup instructions for new users
- [ ] **DOCS-02**: README documents every user-facing action (how to configure, how to run prep, how to do mock defence, how to check status)
- [x] **DOCS-03**: README includes example config files with inline comments
- [x] **DOCS-04**: README documents how to add optional MCP servers (PubMed credentials, field-specific sources)

### Compatibility

- [x] **COMP-01**: System works in Claude Code CLI environment
- [x] **COMP-02**: System works in Open Code CLI environment
- [x] **COMP-03**: All user interactions are via skills/slash commands (`/prepare`, `/mock-defence`, `/setup`, `/status`)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Extended Format Support

- **FMT-01**: System can parse LaTeX source thesis files
- **FMT-02**: System can parse Word (.docx) thesis files

### Advanced Features

- **ADV-01**: Defence day quick reference — concise 1-2 page printable summary
- **ADV-02**: Difficulty progression in mock defence — start easy, escalate
- **ADV-03**: Extensible MCP data sources — documented pattern for users to add field-specific journal MCPs
- **ADV-04**: Thesis self-awareness prompts — structured "own your weaknesses" prep for each limitation
- **ADV-05**: Web search for opponent context (conference talks, blog posts, interviews)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Thesis writing or editing | This is prep, not authoring — tools like Grammarly/Paperpal handle this |
| Real-time defence answer feed | Ethically problematic — undermines the purpose of the defence |
| Grading or pass/fail prediction | Mock evaluation is for prep, not formal assessment |
| Automated institutional submission | Unnecessary complexity and security risk |
| Supervisor real-time collaboration | Async tool — supervisor can review output files offline |
| Bibliometric visualization | VOSviewer/CitNetExplorer already do this; extract insights in text instead |
| Voice/video mock defence | CLI-based tool — text interaction is the right scope |
| Multi-language thesis support | English-first; consider later if demand exists |
| Google Scholar as primary source | No official API, fragile scraping, ToS issues — use Semantic Scholar + OpenAlex |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CONF-01 | Phase 1: Foundation & Configuration | Complete |
| CONF-02 | Phase 1: Foundation & Configuration | Complete |
| CONF-03 | Phase 1: Foundation & Configuration | Complete |
| CONF-04 | Phase 1: Foundation & Configuration | Complete |
| CONF-05 | Phase 1: Foundation & Configuration | Complete |
| CONF-06 | Phase 1: Foundation & Configuration | Complete |
| COMP-01 | Phase 1: Foundation & Configuration | Complete |
| COMP-02 | Phase 1: Foundation & Configuration | Complete |
| COMP-03 | Phase 1: Foundation & Configuration | Complete |
| DOCS-01 | Phase 1: Foundation & Configuration | Complete |
| DOCS-03 | Phase 1: Foundation & Configuration | Complete |
| THES-01 | Phase 2: Thesis Parsing | Complete |
| THES-02 | Phase 2: Thesis Parsing | Complete |
| THES-03 | Phase 2: Thesis Parsing | Complete |
| THES-04 | Phase 2: Thesis Parsing | Complete |
| THES-05 | Phase 2: Thesis Parsing | Complete |
| OPPO-01 | Phase 3: Opponent Research | Complete |
| OPPO-02 | Phase 3: Opponent Research | Complete |
| OPPO-03 | Phase 3: Opponent Research | Complete |
| OPPO-04 | Phase 3: Opponent Research | Complete |
| OPPO-05 | Phase 3: Opponent Research | Complete |
| OPPO-06 | Phase 3: Opponent Research | Complete |
| OPPO-07 | Phase 3: Opponent Research | Complete |
| OPPO-08 | Phase 3: Opponent Research | Complete |
| DOCS-04 | Phase 3: Opponent Research | Complete |
| ANAL-01 | Phase 4: Thesis Analysis | Complete |
| ANAL-02 | Phase 4: Thesis Analysis | Complete |
| ANAL-03 | Phase 4: Thesis Analysis | Complete |
| ANAL-04 | Phase 4: Thesis Analysis | Complete |
| QUES-01 | Phase 5: Question Prediction | Complete |
| QUES-02 | Phase 5: Question Prediction | Complete |
| QUES-03 | Phase 5: Question Prediction | Complete |
| QUES-04 | Phase 5: Question Prediction | Complete |
| QUES-05 | Phase 5: Question Prediction | Complete |
| ORCH-01 | Phase 6: Orchestration Pipeline | Complete |
| ORCH-02 | Phase 6: Orchestration Pipeline | Complete |
| ORCH-03 | Phase 6: Orchestration Pipeline | Complete |
| ORCH-04 | Phase 6: Orchestration Pipeline | Complete |
| MOCK-01 | Phase 7: Mock Defence | Pending |
| MOCK-02 | Phase 7: Mock Defence | Pending |
| MOCK-03 | Phase 7: Mock Defence | Pending |
| MOCK-04 | Phase 7: Mock Defence | Pending |
| MOCK-05 | Phase 7: Mock Defence | Pending |
| MOCK-06 | Phase 7: Mock Defence | Pending |
| DOCS-02 | Phase 7: Mock Defence | Pending |
| DYNA-01 | Phase 8: Dynamic Agents | Complete |
| DYNA-02 | Phase 8: Dynamic Agents | Complete |
| DYNA-03 | Phase 8: Dynamic Agents | Complete |

**Coverage:**
- v1 requirements: 48 total
- Mapped to phases: 48
- Unmapped: 0

---
*Requirements defined: 2026-03-16*
*Last updated: 2026-03-16 after roadmap revision (documentation distributed across phases)*
