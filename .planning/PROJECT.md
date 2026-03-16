# PhD Defence Prep

## What This Is

A multi-agent system built on Claude Code and Open Code that helps PhD candidates (and their supervisors) prepare for thesis defences. The system researches the opponent's academic work, analyzes the thesis for weaknesses and overlaps, predicts likely questions, and provides structured preparation materials — including an interactive mock defence mode.

## Core Value

Predict the opponent's most likely questions by mapping the intersection between their research expertise and the candidate's thesis, so the candidate walks in prepared for the hardest questions.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Orchestrator agent that coordinates all sub-agents and fetches missing data on each run
- [ ] Opponent researcher agent — mines PubMed, Google Scholar, arXiv, web search, LinkedIn/ORCID, and open journals for opponent's publications and research focus
- [ ] PubMed MCP integration for fetching opponent papers (when user provides credentials)
- [ ] Extensible MCP architecture — users can add field-specific journal MCPs
- [ ] Thesis parser supporting PDF, LaTeX, Word, and markdown formats
- [ ] Thesis analysis agents: methodology gaps, literature gaps, logical weaknesses, overlap with opponent's expertise
- [ ] Question prediction agent — combines opponent research + thesis analysis to generate predicted questions with prep talking points
- [ ] Separate suggested responses document (spoiler-free — candidate can check if stuck)
- [ ] Mock defence mode — interactive Q&A where the system asks predicted questions and evaluates candidate's answers
- [ ] Config system — structured YAML/JSON recommended, but supports free-form markdown and guided setup via agent
- [ ] Dynamic agent generation — creates specialized agents based on thesis content and discovered topics
- [ ] Base/template agents for common defence patterns
- [ ] Guided setup agent for less technical users (walks through config creation)
- [ ] Support for both Claude Code and Open Code

### Out of Scope

- Thesis writing or editing assistance — this is prep, not authoring
- Grading or formal evaluation — mock defence evaluates for prep purposes only
- Real-time collaboration between candidate and supervisor — async tool, not a shared workspace
- Automated submission to any academic system

## Context

- The first target user has a biomedical focus, but the system should be field-agnostic
- In PhD defences, opponents typically ask questions related to their own research areas and tend to probe where the candidate's work intersects with or touches on their expertise
- Opponents also look for methodological weaknesses and unsupported claims
- The candidate knows at minimum the opponent's name and institution, but may also have LinkedIn, email, ORCID, or specific paper references
- Users range from technically sophisticated (can write YAML config) to less technical (need guided setup)
- The repo is a "meta repo" — it ships with base agents and generates additional specialized agents based on what's discovered in the thesis and config

## Constraints

- **Runtime**: Must work in Claude Code and Open Code CLI environments
- **Input formats**: Must handle PDF (most common), LaTeX source, Word docs, and markdown for theses
- **API dependencies**: PubMed API requires user-provided credentials; Google Scholar has rate limits and no official API
- **Privacy**: Thesis content is sensitive — all processing should be local, no thesis content sent to third-party services beyond the LLM
- **Extensibility**: MCP-based architecture so users can plug in field-specific data sources

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| MCP-based data source architecture | Allows users to add field-specific journal access without modifying core code | — Pending |
| Questions and responses as separate documents | Lets candidates practice without seeing answers; can peek when stuck | — Pending |
| Structured config with guided fallback | Serves both technical and non-technical users | — Pending |
| Dynamic agent generation from thesis content | Enables deep, topic-specific analysis without pre-building every possible agent | — Pending |
| Field-agnostic with biomedical-first | Build generic but optimize initial templates for biomedical domain | — Pending |

---
*Last updated: 2026-03-16 after initialization*
