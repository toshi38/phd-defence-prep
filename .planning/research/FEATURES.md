# Feature Landscape

**Domain:** PhD Defence Preparation (Multi-Agent System)
**Researched:** 2026-03-16

## Table Stakes

Features users expect. Missing = product feels incomplete.

### Opponent Research & Profiling

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Opponent publication retrieval | The core promise -- you must actually find and analyze the opponent's work. Without this, the entire system is just generic question lists. | High | Requires multi-source aggregation: PubMed, Semantic Scholar, OpenAlex, ORCID, arXiv. Google Scholar has no official API -- use Semantic Scholar + OpenAlex as primary sources. Existing MCP servers (Academix, PubMed MCP) cover much of this. |
| Opponent research focus extraction | Candidates need to understand what the opponent cares about, not just a list of papers. The system must identify themes, methodologies, and recurring topics. | Medium | LLM summarization of publication abstracts/titles. Cluster by topic. This is where the system differentiates from manually reading papers. |
| Opponent institutional/role context | Knowing the opponent is a methods expert vs. a domain specialist changes question predictions entirely. | Low | ORCID public API (free, no auth needed for public data), LinkedIn scraping is fragile -- prefer structured sources. |

### Thesis Analysis

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Multi-format thesis parsing | Theses come in PDF (most common), LaTeX source, Word, and markdown. Refusing common formats is a dealbreaker. | High | PDF is hardest -- use PyMuPDF or MinerU for extraction. LaTeX source is easiest (direct text). Word via python-docx. Markdown is trivial. Must handle figures, tables, equations gracefully (extract captions/labels, skip visual content). |
| Chapter/section structure extraction | The system needs to reason about thesis structure (intro, methods, results, discussion) to map questions to specific sections. | Medium | Heuristic + LLM-based section classification. Most theses follow standard academic structure. LaTeX source provides this for free via \chapter{} commands. |
| Methodology identification & critique | Examiners overwhelmingly focus on methodology. "How did you design your study and why?" is the most common question category. | Medium | LLM analysis of methods sections. Flag: sample size justification, statistical approach choices, data collection methods, potential confounders, alternative approaches not discussed. |
| Literature gap identification | Examiners check whether the candidate has missed relevant work, especially the opponent's own publications. | Medium | Cross-reference thesis bibliography against opponent's publication list. Identify opponent papers the thesis cites vs. does not cite. Flag missing citations to opponent's key work -- this is where questions will come from. |
| Logical weakness detection | Examiners look for unsupported claims, logical leaps, and conclusions that don't follow from the data. | High | LLM analysis with structured prompts. This is genuinely hard to do well -- requires deep reading comprehension. Start with claim-evidence mapping: for each conclusion, what evidence supports it? |

### Question Prediction

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Predicted question generation | This is the headline feature. The system must produce specific, contextual questions -- not generic "what is your contribution?" lists that anyone can Google. | High | Intersection analysis: opponent expertise x thesis content x thesis weaknesses. Questions should reference specific chapters, methods, and claims. Generic questions are worthless -- dozens of free lists exist online (BeMo, Oxbridge Essays, etc. all publish 40+ generic questions). |
| Question categorization | Candidates need to know what type of question they're facing: methodology, literature, contribution, future work, etc. | Low | Standard taxonomy exists in literature. Map each predicted question to category. |
| Preparation talking points per question | Bare questions without guidance are only half the value. Candidates need structured response frameworks. | Medium | For each question: key points to hit, evidence from thesis to reference, potential follow-ups, traps to avoid. |
| Separate suggested responses document | Candidates should practice without seeing answers, then check when stuck. Spoiler-free by default. | Low | Architectural decision already made in PROJECT.md. Two documents: questions (with prep notes) and responses (separate file). |

### Mock Defence

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Interactive Q&A session | Candidates universally report that mock vivas are the single most effective preparation method. Every university guide recommends them. Without an interactive mode, the tool is just a document generator. | Medium | LLM-driven conversation. Ask predicted questions, accept free-form answers, provide feedback. Must maintain examiner persona -- not helpful tutor mode. |
| Answer evaluation with feedback | The mock is useless without evaluation. Candidates need to know if their answers are adequate. | High | LLM-as-judge with rubrics. Evaluate: completeness (did they address the question), accuracy (correct claims), specificity (referenced their own work, not vague), and self-awareness (acknowledged limitations). Research shows rubric-based LLM evaluation is most reliable. |
| Follow-up questions based on answers | Real examiners probe further when answers are incomplete or raise new questions. Static Q&A doesn't replicate this. | Medium | LLM generates follow-ups based on gaps in the candidate's response. This is where LLM conversation ability shines naturally. |

### Configuration & Setup

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Structured config (YAML/JSON) | Technical users need repeatable, version-controllable configuration. Opponent name, thesis path, field, known information. | Low | Standard YAML config. Schema validation. |
| Guided setup for non-technical users | PROJECT.md identifies users ranging from technical to non-technical. A tool that requires hand-editing YAML will lose non-technical users immediately. | Medium | Conversational agent that asks questions and generates config. "What is your opponent's name? Do you have their ORCID?" |
| Multi-format output | Prep materials need to be readable and portable. Markdown is the natural choice for the CLI context, but candidates may want to print or share. | Low | Markdown primary output. Could add PDF export later but not MVP. |

## Differentiators

Features that set product apart. Not expected (because nothing like this exists), but high-value.

### Deep Opponent-Thesis Intersection Analysis

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Opponent expertise x thesis overlap mapping | The killer feature. No existing tool does this. Map the opponent's research themes against thesis chapters to identify exactly where they'll probe. A biomedical opponent who publishes on statistical methods will hammer your stats chapter; one who publishes on the same disease model will probe your domain knowledge. | High | Requires: (1) opponent topic clustering, (2) thesis section topic extraction, (3) overlap scoring, (4) question generation focused on overlaps. This is novel and the core value proposition. |
| Opponent citation gap detection | Identify opponent publications that are relevant to the thesis but NOT cited. These are prime question sources -- "I noticed you didn't reference Smith et al. 2023, which found contradictory results." | Medium | Cross-reference opponent publication list with thesis bibliography. Use Semantic Scholar/OpenAlex for citation data. Flag papers by opponent that share keywords/topics with thesis sections. |
| Opponent methodology preferences | If the opponent consistently uses qualitative methods and the thesis is quantitative, expect methodology comparison questions. If the opponent uses specific statistical approaches the thesis doesn't, expect probing there. | Medium | Analyze methods sections of opponent's papers. Compare with thesis methodology. Flag mismatches as likely question areas. |

### Dynamic Agent Architecture

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Dynamic agent generation from thesis content | Instead of one-size-fits-all analysis, generate specialized agents based on what the thesis actually contains. A thesis with heavy statistical modeling gets a statistics critique agent; one with qualitative interviews gets a qualitative methods agent. | High | Meta-agent reads thesis, identifies key topics/methods, generates specialized sub-agents. This is architecturally novel and matches the PROJECT.md vision. |
| Extensible MCP data sources | Users can plug in field-specific data sources (e.g., a chemistry database MCP, a specific journal API). This makes the tool adaptable across all academic fields without the core team building every integration. | Medium | MCP architecture is designed for this. Core provides PubMed + Semantic Scholar + OpenAlex. Users add domain-specific MCPs. |
| Incremental research across runs | Each run should build on previous findings, not start from scratch. New opponent papers, updated analysis, refined questions. | Medium | Persistent state management. Cache research results. Diff against previous run to highlight new findings. |

### Advanced Mock Defence

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Examiner persona calibration | Simulate the specific opponent's likely questioning style based on their research profile. A methodologist asks differently than a theoretician. | Medium | Use opponent research profile to weight question types and follow-up patterns. Not just random -- informed by actual analysis. |
| Difficulty progression | Start with straightforward questions, escalate to challenging ones. Mirror real defence dynamics where examiners often warm up before probing deeply. | Low | Order questions by predicted difficulty. Escalate follow-ups based on candidate's response quality. |
| Session summary with improvement areas | After a mock session, provide a structured report: strong areas, weak areas, questions to revisit, suggested study focus. | Medium | Aggregate per-answer evaluations into session-level assessment. Map weak answers back to thesis sections for targeted re-preparation. |

### Preparation Quality

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Thesis self-awareness prompts | The #1 examiner complaint is candidates who can't discuss limitations. Generate specific "anticipate and own your weaknesses" preparation. | Medium | For each identified weakness, generate: how to acknowledge it, how to frame it positively, what future work addresses it. Research confirms candidates who discuss limitations proactively "really shine." |
| Defence day quick reference | A concise, printable reference sheet with key talking points, common traps, and thesis-specific reminders. Not the full prep doc -- a cheat sheet for the morning of. | Low | Distill full prep into 1-2 page summary. High signal, low noise. |

## Anti-Features

Features to explicitly NOT build.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Thesis writing/editing assistance | Explicitly out of scope per PROJECT.md. Scope creep that dilutes the core value proposition. Tools like Paperpal, Trinka, and Grammarly already do this well. | Stay focused on defence PREPARATION, not thesis improvement. If analysis reveals writing issues, note them but don't offer to fix. |
| Real-time defence cheating tool (live answer feed) | Viva AI's "Interview Copilot" feeds answers during live sessions. This is ethically problematic for academic defences and undermines the entire purpose of preparation. A defence tests the candidate's understanding, not their ability to read an AI prompt. | Build for genuine preparation, not performance augmentation. Mock mode trains the candidate; it doesn't replace them. |
| Grading or formal evaluation | The system should not pretend to predict outcomes ("you will pass/fail"). Mock evaluation is for preparation, not assessment. | Frame all feedback as "areas to strengthen" not "you scored X%." Use qualitative feedback, not scores. |
| Automated submission to institutional systems | Out of scope, unnecessary complexity, security risk. | Output portable files (markdown, PDF) that users submit manually. |
| Supervisor collaboration platform | Real-time collaboration is explicitly out of scope per PROJECT.md. This is an async preparation tool. | Generate shareable documents. Supervisor can review outputs offline. |
| Full bibliometric visualization | Tools like VOSviewer and CitNetExplorer already handle citation network visualization. Building this is high effort, low value for defence prep. | Extract the analytical insights (overlap, gaps, themes) without building visualization infrastructure. Describe findings in text. |
| Voice/video interaction for mock defence | Viva AI does speech recognition and non-verbal cue assessment. This requires audio/video processing infrastructure that's orthogonal to the CLI-based architecture. | Text-based mock defence in CLI is the right scope. Voice adds complexity without proportional value for preparation quality. |
| Opponent contact or communication features | The tool should not facilitate reaching out to the opponent before the defence. | Provide research about the opponent for the candidate's private preparation only. |
| Multi-language thesis support (initially) | Translation and multilingual NLP adds enormous complexity. Most theses in international academic contexts are in English. | Support English-language theses first. Acknowledge limitation. Consider later if demand exists. |

## Feature Dependencies

```
Thesis Parsing ──────────────────────┬──> Thesis Structure Extraction
                                     ├──> Methodology Identification
                                     ├──> Literature Gap ID
                                     ├──> Logical Weakness Detection
                                     └──> Thesis Topic Extraction ──┐
                                                                     │
Opponent Publication Retrieval ──┬──> Opponent Focus Extraction      │
                                 ├──> Opponent Citation Gap Detection│
                                 └──> Opponent Method Preferences    │
                                                                     │
                              Overlap Mapping <──────────────────────┘
                                     │
                                     v
                            Question Prediction ──┬──> Prep Talking Points
                                                  ├──> Categorization
                                                  ├──> Suggested Responses
                                                  └──> Mock Defence ──> Answer Evaluation
                                                                        Follow-up Questions
                                                                        Session Summary

Config/Setup ──> Orchestrator ──> All Agents
```

Key dependency chains:
- **Thesis parsing is foundational** -- nothing downstream works without it
- **Opponent retrieval is foundational** -- question prediction requires opponent data
- **Overlap mapping requires both** thesis analysis AND opponent profiling to be complete
- **Question prediction depends on overlap mapping** -- this is the critical path
- **Mock defence depends on question prediction** -- you need questions before you can ask them
- **Config/setup is prerequisite to everything** -- the orchestrator needs to know what to do

## MVP Recommendation

Prioritize:

1. **Config system + guided setup** -- users must be able to tell the system what to do (opponent name, thesis location, field). Without this, nothing starts.

2. **Thesis parsing (PDF + markdown)** -- PDF covers 80%+ of theses. Markdown is trivial and useful for development/testing. LaTeX and Word can follow.

3. **Opponent publication retrieval** -- use existing MCP servers (Academix for Semantic Scholar/OpenAlex/arXiv, PubMed MCP for biomedical). Don't build from scratch -- integrate.

4. **Opponent research focus extraction** -- LLM summarization of retrieved publications. This is medium complexity and high value.

5. **Overlap mapping (opponent x thesis)** -- the core differentiator. Even a basic version (keyword/topic overlap) is more valuable than anything else on the market.

6. **Question prediction with talking points** -- the headline deliverable. Must be specific to the thesis and opponent, not generic.

7. **Mock defence (basic)** -- interactive Q&A using predicted questions. Evaluation can start simple (LLM feedback without formal rubrics) and improve.

Defer:
- **LaTeX/Word parsing**: Add after PDF+markdown work. Lower priority input formats.
- **Dynamic agent generation**: Powerful but complex. Start with base agents, add dynamic generation in a later phase.
- **Incremental research across runs**: Cache and diff logic. Ship the single-run experience first.
- **Examiner persona calibration**: Nice refinement for mock mode, but basic mock is valuable without it.
- **Defence day quick reference**: Easy to add once full prep materials exist. Not blocking.

## Sources

- [Viva AI (Meeting With Teacher)](https://meetingwithteacher.com/) -- existing AI tool for interview/viva practice; confirmed feature set via direct inspection
- [Academix MCP Server](https://github.com/xingyulu23/Academix) -- MCP server aggregating OpenAlex, DBLP, Semantic Scholar, arXiv, CrossRef
- [PubMed MCP Server (cyanheads)](https://github.com/cyanheads/pubmed-mcp-server) -- MCP server for PubMed E-utilities
- [Semantic Scholar API](https://www.semanticscholar.org/product/api) -- 200M+ papers, free API, AI-powered recommendations
- [OpenAlex](https://openalex.org/) -- 250M+ scholarly works, fully open, 100K/day rate limit
- [ORCID Public API](https://info.orcid.org/documentation/integration-and-api-faq/) -- free access to public researcher profiles
- [MinerU (PDF Parsing)](https://github.com/opendatalab/MinerU) -- advanced PDF to markdown/JSON with formula and table support
- [LLM-Rubric evaluation approach](https://arxiv.org/html/2501.00274v1) -- rubric-driven LLM evaluation for text quality assessment
- [BeMo 40 Thesis Defense Questions](https://bemoacademicconsulting.com/blog/thesis-defense-questions) -- representative generic question list (what NOT to replicate)
- [Edinburgh Viva Preparation Guide](https://www.docs.hss.ed.ac.uk/iad/Postgraduate/PhD_researchers/Viva_Preparation.pdf) -- university-level preparation guidance
- [Paperpile Thesis Defense Guide](https://paperpile.com/g/thesis-defense/) -- standard preparation advice
- [Lennart Nacke - Turning Thesis Flaws into Power Moves](https://lennartnacke.com/6-ways-i-turn-thesis-flaws-into-power-moves/) -- examiner perspective on how candidates handle weaknesses
- [Grad Coach Viva Preparation](https://gradcoach.com/dissertation-thesis-defence/) -- comprehensive viva preparation framework
- [ScrapingBee Google Scholar API Alternatives](https://www.scrapingbee.com/blog/best-google-scholar-api/) -- confirms no official Google Scholar API exists
- [Anthropic Multi-Agent Research System](https://www.anthropic.com/engineering/multi-agent-research-system) -- architecture patterns for multi-agent research systems
