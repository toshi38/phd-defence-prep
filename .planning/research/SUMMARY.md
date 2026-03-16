# Project Research Summary

**Project:** PhD Defence Prep
**Domain:** Multi-agent LLM system (Claude Code / OpenCode meta-repository)
**Researched:** 2026-03-16
**Confidence:** HIGH

## Executive Summary

PhD Defence Prep is not a traditional application -- it is a **meta-repository of agent definitions, skills, and MCP server configurations** that orchestrate LLM-driven workflows within Claude Code and OpenCode. The system uses an orchestrator-worker pattern: a lead agent reads configuration, spawns specialized subagents (opponent researcher, thesis analyzers, question predictor, mock examiner), and synthesizes their file-based outputs into structured defence preparation materials. The core value proposition is **opponent-specific question prediction** -- intersecting the examiner's research profile with thesis content to generate questions no generic list can provide. Experts build systems like this using file-based inter-agent communication, stateless orchestrators with persistent state files, and MCP servers for extensible data access.

The recommended approach is to build on Claude Code's native subagent system (not the experimental agent teams), use existing MCP servers for academic data access (PubMed, Semantic Scholar, arXiv), and implement a custom MCP server only for thesis parsing and configuration management. The architecture is well-understood: orchestrator reads `status.json`, determines which pipeline phases are incomplete, spawns subagents that read/write to a `.defence/` directory, and advances through setup, research, analysis, synthesis, and interactive preparation phases. TypeScript is the MCP server language; agents are defined as markdown files with YAML frontmatter.

The critical risks are: (1) **citation hallucination** -- the LLM fabricating opponent publications rather than retrieving verified data from APIs, which would poison the entire downstream pipeline; (2) **cascade failure** across the multi-agent pipeline, where bad upstream data propagates silently through every agent; (3) **thesis context overflow** causing the "lost in the middle" effect where methodology chapters are systematically under-analyzed; and (4) **PDF parsing fragility** on academic documents with equations, tables, and complex formatting. All four risks have well-documented mitigations: API-first data retrieval with verification, inter-agent validation contracts, section-level thesis chunking, and multi-format input support with fallback parsers.

## Key Findings

### Recommended Stack

This project has two distinct layers. The **agent layer** is pure markdown: agent definitions in `.claude/agents/`, skills in `.claude/skills/`, and memory in `CLAUDE.md` and `.claude/agent-memory/`. No build step, no dependencies. The **MCP server layer** is TypeScript/Node.js, providing tools for thesis parsing, configuration management, and academic API access.

**Core technologies:**
- **Claude Code subagents**: Primary orchestration mechanism -- each agent gets its own context window, model selection, and tool restrictions. Stable, documented, supports up to 10 concurrent subagents.
- **MCP SDK (`@modelcontextprotocol/sdk` ^1.27)**: Official TypeScript SDK for building custom MCP servers. Used with `zod` for input validation.
- **Existing MCP servers**: PubMed (`@cyanheads/pubmed-mcp-server`), arXiv (`blazickjp/arxiv-mcp-server`), Semantic Scholar. Use these rather than building from scratch.
- **`pdf-parse` ^2.4 + `mammoth` ^1.12**: Document parsing for PDF and Word formats. `latex-utensils` for LaTeX source.
- **TypeScript ^5.7 on Node.js >=20.16**: MCP server development. `tsx` for execution, Vitest for testing, Biome for linting.

**Critical version constraint:** Node.js >=20.16 is required by `pdf-parse` v2.

### Expected Features

**Must have (table stakes):**
- Opponent publication retrieval from verified API sources (PubMed, Semantic Scholar, ORCID, arXiv)
- Opponent research focus extraction (themes, methodologies, recurring topics)
- Multi-format thesis parsing (PDF primary, markdown for dev, LaTeX and Word secondary)
- Chapter/section structure extraction from thesis
- Methodology identification and critique framing
- Literature gap identification (cross-referencing thesis bibliography against opponent publications)
- Predicted question generation that is opponent-specific, not generic
- Question categorization with preparation talking points
- Separate suggested responses document (spoiler-free by default)
- Interactive mock defence Q&A with answer evaluation and follow-up questions
- Structured configuration (YAML) with guided setup for non-technical users

**Should have (differentiators):**
- Opponent expertise x thesis overlap mapping -- the killer feature, no existing tool does this
- Opponent citation gap detection (opponent papers relevant to thesis but not cited)
- Opponent methodology preference analysis (methodological mismatch detection)
- Dynamic agent generation based on thesis content (specialized analysis agents)
- Examiner persona calibration for mock defence
- Session summary with improvement areas after mock defence
- Thesis self-awareness prompts (how to discuss limitations proactively)

**Defer (v2+):**
- LaTeX and Word parsing (after PDF + markdown work)
- Dynamic agent generation from thesis content (start with fixed base agents)
- Incremental research across runs (ship single-run experience first)
- Examiner persona calibration (basic mock is valuable without it)
- Defence day quick reference sheet
- Difficulty progression in mock defence

### Architecture Approach

The system follows an **orchestrator-worker pattern** with file-based inter-agent communication. The orchestrator acts as a state machine, reading `status.json` to determine pipeline progress and spawning only the subagents needed to advance to the next phase. All inter-agent data flows through well-structured files in a `.defence/` directory, making the system debuggable, resumable, and human-readable. User entry points are implemented as skills (slash commands) with `context: fork` for subagent execution.

**Major components:**
1. **Orchestrator agent** -- reads config and status, coordinates the 5-phase pipeline (setup, research, analysis, synthesis, interactive prep), spawns subagents in correct order
2. **Opponent researcher** -- mines PubMed, Semantic Scholar, ORCID, and web search via MCP tools; writes verified opponent profile to `.defence/opponent/`
3. **Thesis parser** -- extracts and chunks thesis content into searchable markdown files in `.defence/thesis/`; handles PDF, markdown, LaTeX, Word
4. **Analysis agents (4 parallel)** -- methodology gaps, literature gaps, logical weaknesses, opponent-thesis overlap; each writes to `.defence/analysis/`
5. **Question predictor** -- synthesizes all analysis and opponent data into predicted questions with talking points; writes `.defence/questions.md` and `.defence/responses.md`
6. **Mock defence agent** -- interactive Q&A using predicted questions; evaluates answers, generates follow-ups, logs sessions
7. **Config system + guided setup** -- YAML configuration with conversational setup skill for non-technical users
8. **MCP servers** -- PubMed, arXiv, Semantic Scholar for academic data; custom server for thesis parsing and config management

### Critical Pitfalls

1. **Citation hallucination** -- LLMs fabricate ~20% of academic citations outright. NEVER let the LLM generate publication lists from memory. All publications must come from verified API sources with DOI/PMID provenance. This is the foundational data integrity issue.
2. **Cascade failure across pipeline** -- Bad upstream agent data (e.g., fabricated opponent profile) propagates silently through every downstream agent. Implement explicit validation contracts between agents; the orchestrator must verify intermediate outputs, not just final outputs.
3. **Thesis context overflow / lost-in-the-middle** -- Theses are 150-400 pages. Feeding them as a single block causes up to 30% accuracy loss on mid-document content (methodology chapters). Parse into semantic sections and analyze each with focused agents.
4. **PDF parsing fragility** -- Academic PDFs with equations, tables, and complex layouts break standard parsers. Support LaTeX source and markdown as first-class inputs; use pipeline approach for PDF with quality validation.
5. **Generic question prediction** -- Without rich opponent data, the LLM falls back to generic defence questions available on any blog. Every predicted question must cite a specific opponent publication AND a specific thesis section, or it gets flagged as low-quality.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation and Configuration

**Rationale:** Everything depends on configuration and project structure. The orchestrator pattern, `.defence/` directory structure, and config schema must exist before any agent can do useful work. This phase also establishes the MCP server infrastructure and validation patterns that prevent cascade failures.
**Delivers:** Working config system (YAML schema + guided setup skill), `.defence/` directory structure, `.mcp.json` with PubMed MCP configured, `CLAUDE.md` project instructions, orchestrator skeleton with `status.json` state machine, inter-agent validation contracts.
**Addresses:** Config/setup features, orchestrator as state machine pattern.
**Avoids:** Cascade failure (P2) by designing validation into the orchestrator from day one; MCP reliability (P8) by establishing health checks and error handling patterns.

### Phase 2: Thesis Parsing and Processing

**Rationale:** Thesis parsing is foundational -- all analysis agents depend on parsed thesis content. PDF parsing is the hardest technical problem in the project and must be validated early. Starting with PDF + markdown provides 80%+ format coverage.
**Delivers:** Thesis parser MCP server (PDF and markdown support), section-level chunking into `.defence/thesis/`, thesis metadata extraction, parsing quality validation.
**Uses:** `pdf-parse` v2, `mammoth`, MCP SDK, `zod`.
**Implements:** Thesis parser component, file-based inter-agent communication pattern.
**Avoids:** Context overflow (P3) by establishing section-level chunking from the start; PDF parsing failure (P5) by implementing quality checks and multi-format support.

### Phase 3: Opponent Research

**Rationale:** Opponent research has no dependency on thesis parsing (only on config) and can be built in parallel with Phase 2. It is the second foundational data source -- overlap analysis and question prediction both require opponent data. Getting data integrity right here prevents cascade failures downstream.
**Delivers:** Opponent researcher agent, multi-source publication retrieval (PubMed MCP, Semantic Scholar, ORCID, web search), opponent profile with verified publications and research themes, citation verification pipeline.
**Uses:** PubMed MCP server, Semantic Scholar API, ORCID API, Claude Code WebSearch/WebFetch.
**Implements:** Opponent researcher component, MCP-based extensible data sources pattern.
**Avoids:** Citation hallucination (P1) by requiring all publications to have verified external identifiers; Google Scholar dependency (P4) by using legitimate APIs as primary sources.

### Phase 4: Thesis Analysis Agents

**Rationale:** Analysis requires both parsed thesis (Phase 2) and opponent data (Phase 3). Four parallel analysis agents cover the key dimensions: methodology gaps, literature gaps, logical weaknesses, and opponent-thesis overlap. The overlap analyzer is the core differentiator and depends on both data sources.
**Delivers:** Four analysis agent definitions (methodology, literature, logic, overlap), structured analysis outputs in `.defence/analysis/`, confidence levels on all critiques, field-agnostic base agents.
**Implements:** Parallel subagent execution, section-level thesis analysis, opponent-thesis intersection mapping.
**Avoids:** Lost-in-the-middle (P3) by analyzing sections individually; overconfident methodology assessment (P10) by framing as "areas to prepare to defend" with confidence levels; field bias (P14) by keeping base agents field-agnostic.

### Phase 5: Question Prediction and Synthesis

**Rationale:** Question prediction is the headline deliverable and depends on all upstream analysis being complete. This phase also builds the orchestrator's full pipeline coordination logic (tying Phases 2-5 together) and produces the primary user-facing output documents.
**Delivers:** Question predictor agent, predicted questions with opponent-thesis intersection reasoning, categorized questions with preparation talking points, separate suggested responses document, full orchestrator pipeline via `/prepare` skill.
**Implements:** Question predictor component, orchestrator full pipeline, `/prepare` and `/status` skills.
**Avoids:** Generic questions (P6) by requiring each question to cite opponent publication + thesis section; cascade failure (P2) by validating all upstream data before synthesis.

### Phase 6: Mock Defence and Interactive Features

**Rationale:** Mock defence is the final pipeline stage and depends on having predicted questions. It is the highest-value interactive feature but requires all upstream components to be working. Session logging enables iterative improvement.
**Delivers:** Mock defence agent, interactive Q&A with answer evaluation and follow-up questions, session logging to `.defence/mock-sessions/`, `/mock-defence` skill.
**Implements:** Mock defence component, examiner persona (basic), answer evaluation with rubrics.
**Avoids:** All upstream pitfalls compound here -- this phase is only as good as the data pipeline feeding it.

### Phase 7: Polish and Advanced Features

**Rationale:** Enhancement phase for features that improve quality but are not essential for a working system. Dynamic agent generation, additional format support, examiner persona calibration, and defence day quick reference.
**Delivers:** LaTeX and Word parsing support, dynamic agent generation from thesis content, examiner persona calibration, difficulty progression in mock, defence day quick reference sheet, incremental research across runs.
**Implements:** Dynamic agent generation pattern, extended format support, advanced mock features.

### Phase Ordering Rationale

- **Phases 1-3 establish data foundations.** Config comes first because everything reads it. Thesis parsing and opponent research are independent of each other but both feed Phase 4, so they should be built in parallel where possible.
- **Phase 4 (analysis) must follow both data phases.** The overlap analyzer -- the core differentiator -- requires both thesis content and opponent profile.
- **Phase 5 (synthesis) is the critical path.** Question prediction is the headline feature and requires all analysis to be complete. The orchestrator's full pipeline logic belongs here because it cannot be tested without all subagents.
- **Phase 6 (mock defence) is the interactive layer.** It depends on questions existing but is otherwise self-contained.
- **Phase 7 is enhancement.** Every feature here improves an already-working system rather than enabling core functionality.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Thesis Parsing):** PDF parsing for academic documents is a known hard problem. Needs evaluation of `pdf-parse` v2 vs `Docling` vs `Marker` on real thesis PDFs. The chunking strategy (section boundaries, equation handling, table extraction) needs prototyping.
- **Phase 3 (Opponent Research):** Multi-source publication deduplication and reconciliation needs investigation. Semantic Scholar and PubMed return overlapping but not identical records -- merge strategy matters.
- **Phase 4 (Analysis Agents):** The overlap mapping algorithm (how to score opponent expertise against thesis sections) is novel and has no established pattern. Needs experimentation.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation):** YAML config, MCP server setup, and orchestrator state machine are well-documented Claude Code patterns.
- **Phase 5 (Question Prediction):** LLM synthesis with structured prompts is a well-understood pattern. The quality depends on upstream data, not on novel techniques.
- **Phase 6 (Mock Defence):** Interactive LLM Q&A with evaluation is a standard conversational AI pattern.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All core technologies verified against official documentation. MCP SDK, Claude Code subagents, and document parsing libraries are well-documented and actively maintained. Only MEDIUM-confidence items are LaTeX parsing (inherently lossy) and some community MCP servers. |
| Features | HIGH | Feature landscape well-researched against existing tools (Viva AI), academic preparation literature, and examiner perspectives. Clear separation of table stakes vs differentiators vs anti-features. Dependency chain is well-mapped. |
| Architecture | HIGH | Orchestrator-worker pattern directly validated by Anthropic's own multi-agent research system. Subagent approach confirmed as superior to experimental agent teams. File-based communication is the documented pattern. One MEDIUM area: dynamic agent generation has a session-reload caveat. |
| Pitfalls | HIGH | Critical pitfalls backed by peer-reviewed research (ICLR 2025 multi-agent failures, Lost in the Middle, CVPR 2025 PDF parsing benchmarks). Prevention strategies are concrete and actionable. |

**Overall confidence:** HIGH

### Gaps to Address

- **Thesis PDF parsing quality on real documents:** No benchmarking has been done on actual thesis PDFs yet. The first real thesis will reveal parsing gaps. Plan for a "parsing quality review" step where the user validates extracted content before analysis begins.
- **Multi-source publication deduplication:** When the same paper appears in PubMed, Semantic Scholar, and ORCID with slightly different metadata, how do we merge? Needs a deduplication strategy (DOI-based primary, fuzzy title matching fallback).
- **Overlap mapping algorithm:** The opponent-thesis intersection analysis is the core differentiator but has no established implementation pattern. It needs prototyping: topic extraction from both sides, similarity scoring, and threshold tuning.
- **Dynamic agent generation reliability:** The MEDIUM-confidence pattern. Start with rich prompts to general-purpose subagents rather than file-based agent creation (avoids session-reload issues). Revisit when Claude Code stabilizes this feature.
- **Token cost estimation:** Multi-agent pipelines can be expensive. No cost modeling has been done. Should estimate token usage per phase and offer "quick" vs "deep" analysis modes.
- **Non-biomedical field testing:** The first user is biomedical, but the system claims field-agnostic design. Needs validation with at least one non-biomedical thesis (CS, humanities, social science) before claiming generality.

## Sources

### Primary (HIGH confidence)
- [Claude Code Sub-agents Documentation](https://code.claude.com/docs/en/sub-agents)
- [Claude Code Skills Documentation](https://code.claude.com/docs/en/skills)
- [Claude Code MCP Documentation](https://code.claude.com/docs/en/mcp)
- [Claude Code Agent Teams Documentation](https://code.claude.com/docs/en/agent-teams)
- [OpenCode Agents Documentation](https://opencode.ai/docs/agents/)
- [OpenCode Skills Documentation](https://opencode.ai/docs/skills/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Anthropic Multi-Agent Research System](https://www.anthropic.com/engineering/multi-agent-research-system)
- [MCP Architecture Specification](https://modelcontextprotocol.io/specification/2025-06-18/architecture)
- [Semantic Scholar API](https://www.semanticscholar.org/product/api)
- [ORCID API Documentation](https://info.orcid.org/documentation/api-tutorials/api-tutorial-searching-the-orcid-registry/)
- [NCBI E-utilities Documentation](https://www.ncbi.nlm.nih.gov/books/NBK25497/)
- [pdf-parse on npm](https://www.npmjs.com/package/pdf-parse)
- [mammoth on npm](https://www.npmjs.com/package/mammoth)

### Secondary (MEDIUM confidence)
- [Why Do Multi-Agent LLM Systems Fail? (ICLR 2025)](https://arxiv.org/abs/2503.13657) -- multi-agent failure taxonomy
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) -- context window attention degradation
- [OmniDocBench (CVPR 2025)](https://openaccess.thecvf.com/content/CVPR2025/papers/Ouyang_OmniDocBench_Benchmarking_Diverse_PDF_Document_Parsing_with_Comprehensive_Annotations_CVPR_2025_paper.pdf) -- PDF parsing benchmarks
- [Real Faults in MCP Software Taxonomy](https://arxiv.org/html/2603.05637v1) -- MCP reliability issues
- [ChatGPT Fabricated References Study](https://studyfinds.org/chatgpts-hallucination-problem-fabricated-references/)
- [JMIR Citation Fabrication Study](https://mental.jmir.org/2025/1/e80371)
- [blazickjp/arxiv-mcp-server](https://github.com/blazickjp/arxiv-mcp-server)
- [latex-utensils on npm](https://www.npmjs.com/package/latex-utensils)
- [Agent Skills Open Standard](https://agentskills.io)
- [Viva AI (Meeting With Teacher)](https://meetingwithteacher.com/)

### Tertiary (LOW confidence)
- [Claude Code Swarm Orchestration Skill](https://gist.github.com/kieranklaassen/4f2aba89594a4aea4ad64d753984b2ea) -- community reference for multi-agent orchestration patterns
- [Semantic Scholar MCP Server (JackKuo666)](https://github.com/JackKuo666/semanticscholar-MCP-Server) -- multiple implementations exist, needs evaluation

---
*Research completed: 2026-03-16*
*Ready for roadmap: yes*
