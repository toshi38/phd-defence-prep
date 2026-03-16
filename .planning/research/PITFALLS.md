# Domain Pitfalls

**Domain:** Multi-agent PhD defence preparation system (Claude Code / Open Code)
**Researched:** 2026-03-16

---

## Critical Pitfalls

Mistakes that cause rewrites, broken trust with users, or fundamental architecture failures.

### Pitfall 1: Fabricated Academic Citations and Opponent Publication Hallucination

**What goes wrong:** The opponent researcher agent generates plausible-looking but entirely fake publication titles, DOIs, and citation metadata. The LLM fills in patterns it has seen rather than retrieving verified data. Studies show GPT-4o fabricates ~20% of academic citations outright and 45% of "real" citations contain bibliographic errors. Less-studied fields see fabrication rates near 30%. This is devastating for a defence prep tool -- preparing for questions based on papers the opponent never wrote destroys user trust and wastes preparation time.

**Why it happens:** LLMs predict probable next tokens, not verified facts. When asked to list an opponent's publications, the model generates plausible author-topic-journal combinations rather than retrieving actual records. The more obscure the opponent's subfield, the worse the hallucination rate.

**Consequences:**
- Candidate prepares for questions based on research interests the opponent does not actually have
- Predicted questions miss the opponent's actual areas of expertise
- Complete loss of user confidence in the system

**Warning signs:**
- Publications listed without DOI, PMID, or verifiable identifier
- Paper titles that sound generic rather than specific (e.g., "A Study on X in Y" patterns)
- Publication counts that seem too high or too low for the career stage
- Journals that do not exist or are not indexed

**Prevention:**
- NEVER let the LLM generate publication lists from memory. All publications MUST come from verified API sources (PubMed, Semantic Scholar, ORCID, CrossRef)
- Treat LLM-generated publication data as hallucinated until verified against an external source
- Implement a verification pipeline: every cited paper must resolve to a real DOI or PMID
- Clearly label unverified information in output documents
- Show provenance: every publication should link to its source API record

**Detection:** Automated check that every publication in output has a verifiable external identifier. Flag any that do not.

**Phase:** Must be addressed in Phase 1 (opponent researcher agent). This is the foundational data integrity issue.

**Confidence:** HIGH -- well-documented across multiple studies ([Study Finds](https://studyfinds.org/chatgpts-hallucination-problem-fabricated-references/), [JMIR](https://mental.jmir.org/2025/1/e80371), [arXiv ICLR analysis](https://spylab.ai/blog/hallucinations/))

---

### Pitfall 2: Cascade Failure Across Multi-Agent Pipeline

**What goes wrong:** The system has a sequential dependency chain: opponent research feeds thesis analysis, which feeds question prediction, which feeds mock defence. A failure in an upstream agent (e.g., opponent researcher returns garbage data) silently propagates through every downstream agent, producing confidently wrong outputs that look reasonable on the surface.

**Why it happens:** Research on multi-agent LLM systems (ICLR 2025) identified 14 failure modes across 7 SOTA systems, with failure rates between 41-87%. The most dangerous failures are FM-3.2 (no or incomplete verification) and FM-2.4 (information withholding), where agents fail to validate inputs from upstream agents and proceed with faulty data. Each agent trusts its inputs and adds its own reasoning, making the final output appear well-supported even when the foundation is wrong.

**Consequences:**
- Predicted questions are based on incorrect premises
- Methodology critiques may target strengths rather than actual weaknesses
- The entire preparation package looks polished but is misleading

**Warning signs:**
- Downstream agents never raise errors or uncertainty about upstream data
- Question predictions feel generic rather than specific to the opponent
- Thesis analysis does not reference specific sections, pages, or passages

**Prevention:**
- Implement explicit data validation contracts between agents: each agent checks the structure and plausibility of its inputs before processing
- Use structured data formats (not free text) for inter-agent communication so validation can be automated
- Build a "confidence propagation" system: if upstream data has low confidence, downstream outputs must inherit and display that low confidence
- The orchestrator should verify intermediate outputs, not just final outputs
- Include a "sanity check" step: does the opponent's research profile make sense given their institution and career stage?

**Detection:** Orchestrator compares intermediate outputs against basic heuristics (e.g., "did we find at least N publications from known databases?", "do the thesis sections referenced actually exist?")

**Phase:** Must be designed into the orchestrator from Phase 1. Retrofitting validation into a working pipeline is significantly harder.

**Confidence:** HIGH -- based on ICLR 2025 multi-agent failure taxonomy ([arXiv 2503.13657](https://arxiv.org/abs/2503.13657))

---

### Pitfall 3: Thesis Context Overflow and Lost-in-the-Middle Degradation

**What goes wrong:** PhD theses are typically 150-400 pages. Even with 200K+ token context windows, a full thesis will consume most or all available context. Research shows LLMs exhibit a U-shaped attention curve: they attend well to the beginning and end of context but lose up to 30% accuracy on information positioned in the middle. For a thesis, this means methodology sections and key arguments in the body chapters are systematically under-analyzed.

**Why it happens:** Transformer attention mechanisms with rotary position embeddings (RoPE) introduce long-term decay, causing models to deprioritize middle tokens. This is architectural, not a bug -- it affects all current frontier models including Claude Opus, GPT-4, and Gemini 2.5 (confirmed in 2025 testing of 18 frontier models).

**Consequences:**
- Key weaknesses in methodology chapters (typically mid-thesis) go undetected
- Literature review gaps are missed (also typically mid-thesis)
- Analysis skews toward introduction (motivations) and conclusion (implications) -- exactly the parts candidates already know best
- Mock defence questions cluster around surface-level topics rather than deep methodological issues

**Warning signs:**
- Analysis references disproportionately cite early and late chapters
- Methodology critique is shallow or generic
- System finds "weaknesses" that are actually addressed elsewhere in the thesis

**Prevention:**
- NEVER feed the entire thesis as a single context block. Implement section-level analysis with a structured chunking strategy
- Parse the thesis into semantic sections (introduction, literature review, methodology, results per chapter, discussion, conclusion)
- Analyze each section with a focused agent that receives targeted context
- Use a synthesis agent that combines section-level findings, rather than trying to analyze the whole document at once
- For cross-reference analysis (e.g., "does the methodology support the claims in the results?"), explicitly pass both relevant sections together

**Detection:** Track which thesis sections are referenced in the analysis output. Alert if coverage is uneven.

**Phase:** Must be addressed in Phase 1 (thesis parser) and Phase 2 (analysis agents). The parsing strategy directly determines analysis quality.

**Confidence:** HIGH -- "Lost in the Middle" is extensively documented ([arXiv 2307.03172](https://arxiv.org/abs/2307.03172), [2025 frontier model testing](https://www.morphllm.com/lost-in-the-middle-llm))

---

### Pitfall 4: Google Scholar Dependency Without Fallback

**What goes wrong:** The opponent researcher agent relies heavily on Google Scholar to find the opponent's publications and citation network. Google Scholar has no official API, aggressively rate-limits automated access (IP bans, CAPTCHAs), and explicitly prohibits scraping in its ToS. The system works in development and then breaks unpredictably in production when Google blocks the requests.

**Why it happens:** Google Scholar is the most comprehensive academic search engine, so it is the obvious first choice. But unlike PubMed (which has E-utilities API) or Semantic Scholar (which has a free API), Google Scholar provides no legitimate programmatic access. Every scraping solution is fragile and violates ToS.

**Consequences:**
- Opponent research fails silently or returns incomplete results
- Users in institutions with strict network policies cannot use scraping approaches
- System appears unreliable -- "it worked yesterday but not today"
- Legal/ethical risk if deployed at academic institutions

**Warning signs:**
- Tests pass locally but fail in CI or on different networks
- Intermittent HTTP 429 or CAPTCHA errors
- Results vary dramatically between runs

**Prevention:**
- Use legitimate APIs as primary sources: Semantic Scholar API (free, 100 requests/second), PubMed E-utilities (3 req/s without key, 10/s with key), ORCID public API, CrossRef API, OpenAlex API
- Treat Google Scholar as an optional enhancement, not a dependency. The system must produce useful results with zero Google Scholar access
- Implement a multi-source reconciliation strategy: query multiple APIs and merge/deduplicate results
- Make data source failures visible to the user: "Found 12 publications via Semantic Scholar, 8 via PubMed. Google Scholar unavailable."

**Detection:** Health checks on each data source during setup. Report which sources are available and which are not.

**Phase:** Phase 1 (opponent researcher). Must be designed around multiple sources from the start.

**Confidence:** HIGH -- Google Scholar's lack of API and anti-scraping stance is well-established ([ScrapingBee analysis](https://www.scrapingbee.com/blog/best-google-scholar-api/), [NCBI E-utilities docs](https://www.ncbi.nlm.nih.gov/books/NBK25497/))

---

### Pitfall 5: PDF Parsing Failures on Academic Theses

**What goes wrong:** Academic theses contain complex formatting: mathematical equations (inline and display), tables with merged cells, figures with captions, footnotes, multi-column layouts, LaTeX-generated PDFs with non-standard font encodings, and scanned appendices. Standard PDF parsers extract garbled text, lose table structure, and miss equations entirely. A thesis that cannot be properly parsed cannot be properly analyzed.

**Why it happens:** PDF is a presentation format, not a semantic format. Academic PDFs generated by different LaTeX templates, Word versions, and institutional formatting tools produce wildly different internal structures. OmniDocBench (CVPR 2025) benchmarks show that no single parser handles all document element types well. Rule-based parsers fail on equations; ML-based parsers fail on unusual layouts.

**Consequences:**
- Methodology sections with statistical formulas are parsed as gibberish
- Tables of results lose their row/column structure, making data analysis impossible
- Section boundaries are detected incorrectly, causing misattribution of content
- The LLM receives garbled input and produces confidently wrong analysis

**Warning signs:**
- Extracted text contains sequences of random characters or Unicode symbols
- Table data appears as unstructured text blobs
- Section headers are not detected or are merged with body text
- Inline equations are missing from extracted text

**Prevention:**
- Support LaTeX source and Markdown as first-class inputs (not just PDF) -- these are dramatically easier to parse correctly
- For PDF: use a pipeline approach. Try Docling (IBM, handles equations + tables + layout) or Marker (for general academic PDFs). Fall back to PyMuPDF for basic text extraction
- Implement a parsing quality check: after extraction, verify that expected structural elements are present (sections, references, tables)
- Show the user a parsing report: "Detected 7 chapters, 12 tables, 3 figures, 45 equations. Review accuracy?"
- Allow manual correction of parsing errors before analysis begins

**Detection:** Post-parsing validation that checks section count, reference detection, table/figure counts against expected norms for a thesis.

**Phase:** Phase 1 (thesis parser). This is the data ingestion layer -- everything downstream depends on it.

**Confidence:** HIGH -- well-documented across multiple PDF parsing benchmarks ([OmniDocBench CVPR 2025](https://openaccess.thecvf.com/content/CVPR2025/papers/Ouyang_OmniDocBench_Benchmarking_Diverse_PDF_Document_Parsing_with_Comprehensive_Annotations_CVPR_2025_paper.pdf), [Comparative study](https://arxiv.org/html/2410.09871v1))

---

## Moderate Pitfalls

### Pitfall 6: Generic Question Prediction (Not Opponent-Specific)

**What goes wrong:** The question prediction agent generates generic PhD defence questions ("Why did you choose this methodology?", "What are the limitations of your study?") rather than opponent-specific questions that reflect the intersection of the opponent's research expertise with the thesis content. Generic questions are available on any "how to prepare for a PhD defence" blog post. The entire value proposition of this system is opponent-specific prediction.

**Why it happens:** Without a rich, verified opponent research profile, the LLM falls back to its training data about PhD defences -- which is full of generic question lists. Even with opponent data, the model may take the easy path and generate surface-level questions rather than doing the hard analytical work of finding research intersections.

**Prevention:**
- Make the question prediction agent's prompt explicitly require: (a) citing which opponent publication motivates each question, (b) citing which thesis section the question targets, and (c) explaining the intersection
- Implement a question quality filter: reject any question that could be asked without knowledge of the specific opponent
- Require the agent to output a structured "question reasoning chain" before the final question: [opponent expertise area] + [thesis weakness/overlap] = [specific question]
- Include example high-quality vs low-quality questions in the agent's system prompt

**Detection:** Automated check: does each predicted question reference at least one specific opponent publication AND one specific thesis section? If not, flag as generic.

**Phase:** Phase 2 (question prediction). But quality depends entirely on Phase 1 opponent data quality.

**Confidence:** MEDIUM -- based on general LLM tendency toward generic outputs and domain knowledge of PhD defence preparation

---

### Pitfall 7: Claude Code Agent Teams Experimental Limitations

**What goes wrong:** The project plans to use Claude Code's multi-agent capabilities, but agent teams are experimental (disabled by default), have no session resumption for in-process teammates, cannot nest teams, and have task status lag issues. Building a production system on experimental features risks breakage with every Claude Code update.

**Why it happens:** Agent teams are new (requires Claude Code v2.1.32+). The documented limitations include: `/resume` and `/rewind` do not restore in-process teammates, task status sometimes fails to update (blocking dependent tasks), no nested teams (teammates cannot spawn sub-teams), and the lead is fixed for the team's lifetime.

**Prevention:**
- Use subagents (not agent teams) for the core pipeline. Subagents are stable, lower token cost, and sufficient for the sequential orchestration this project needs (opponent research -> thesis analysis -> question prediction)
- Reserve agent teams for genuinely parallel work (e.g., multiple thesis analysis dimensions running simultaneously)
- Design the orchestrator to work with subagents as the primary pattern, with agent teams as an optional upgrade path
- Pin Claude Code versions and test against updates before upgrading
- Implement graceful degradation: if a subagent fails, the orchestrator should retry or report, not crash

**Detection:** Monitor Claude Code release notes for agent team stability changes. Test the orchestrator against new versions in CI before adopting.

**Phase:** Phase 1 (orchestrator design). Architecture decisions around agent coordination are hard to change later.

**Confidence:** HIGH -- limitations are documented in [official Claude Code docs](https://code.claude.com/docs/en/agent-teams)

---

### Pitfall 8: MCP Server Reliability and Configuration Fragility

**What goes wrong:** The project plans an MCP-based architecture for extensible data sources. In practice, MCP servers have documented reliability issues: server startup failures from misconfiguration (37 documented fault cases), session handling bugs when multiple clients connect, and tool connection instability. When an MCP tool call fails, Claude may silently switch to internal model knowledge (hallucination) rather than reporting the failure.

**Why it happens:** MCP is a relatively new protocol. Host misconfiguration, credential management issues, and lack of robust error handling are common. The "fail silently to hallucination" behavior is particularly dangerous because the system appears to work while producing unverified data.

**Prevention:**
- Implement explicit MCP health checks at startup: verify each configured server is reachable and responding correctly before starting the pipeline
- Wrap every MCP tool call with error handling that distinguishes "tool returned no results" from "tool failed to execute"
- NEVER allow the LLM to silently fall back to internal knowledge when an MCP tool fails. Force an explicit error path
- Provide clear user-facing messages: "PubMed MCP server is not configured. Opponent research will be limited to Semantic Scholar and ORCID."
- Keep MCP server configurations simple. Document setup requirements clearly for each data source

**Detection:** MCP health check dashboard at startup. Log every tool call result (success/failure/empty).

**Phase:** Phase 1 (MCP architecture). Error handling patterns must be established before building data source integrations.

**Confidence:** HIGH -- documented in [MCP fault taxonomy](https://arxiv.org/html/2603.05637v1) and [Claude Code MCP issues](https://github.com/anthropics/claude-code/issues/464)

---

### Pitfall 9: Dynamic Agent Generation Produces Unreliable or Drifting Agents

**What goes wrong:** The project plans to dynamically generate specialized agents based on thesis content and discovered topics. Dynamically generated prompts are inherently less tested than hand-crafted ones. The generated agent may: disobey its role specification (FM-1.2), drift into irrelevant analysis (FM-2.3 task derailment), or produce outputs that conflict with other agents' findings without resolution.

**Why it happens:** The LLM generating agent prompts may not produce precise enough role specifications. Generated agents lack the testing and iteration that hand-crafted agents receive. The multi-agent failure taxonomy shows that role specification violations and task derailment are among the most common failure modes.

**Prevention:**
- Start with a fixed set of well-tested base agents that cover the most common analysis dimensions (methodology, literature, claims/evidence, statistical validity)
- Use dynamic generation only to create narrowly-scoped specialist agents that augment (not replace) base agents
- Template the dynamic agent prompts: the LLM fills in topic-specific details within a well-tested prompt structure, rather than generating entire prompts from scratch
- Validate dynamically generated agent outputs against a quality rubric before including them in the final preparation materials
- Limit dynamic agents to read-only analysis (they produce findings, not recommendations)

**Detection:** Compare dynamic agent outputs against base agent outputs for the same thesis sections. Flag contradictions for human review.

**Phase:** Phase 3 or later. Get the fixed agent pipeline working reliably first. Dynamic generation is an enhancement, not a prerequisite.

**Confidence:** MEDIUM -- based on multi-agent failure research and prompt engineering best practices

---

### Pitfall 10: Overconfident Methodology Assessment Without Domain Expertise

**What goes wrong:** The system assesses methodology weaknesses in the thesis, but LLMs lack genuine domain expertise in specialized fields (e.g., biomedical statistics, specific laboratory techniques, niche theoretical frameworks). The system may flag valid methodologies as weak, miss actual statistical errors, or generate superficially plausible but domain-incorrect critiques.

**Why it happens:** LLMs perform well on structured, common tasks but struggle with domain-specific reasoning. A biomedical thesis might use field-standard techniques that the LLM incorrectly critiques because it does not understand the norms of that subfield. Research shows a "dichotomy between strong performance in structured tasks and persistent challenges in domain adaptation."

**Prevention:**
- Always present methodology assessment as "areas to prepare to defend" rather than "flaws in your thesis." The framing is preparation, not evaluation
- Include confidence levels on every critique: "This may be a weakness (medium confidence) -- verify with your supervisor"
- For statistical methodology, be explicit about what the system can and cannot assess. It can identify potential areas of concern; it cannot replace a statistician's review
- Allow users to dismiss critiques with a reason, creating a feedback loop
- Include the thesis's own stated limitations section as context -- do not "discover" weaknesses the author already acknowledged

**Detection:** Track whether critiques reference specific statistical tests, sample sizes, or methodological details (specific = higher quality) vs. generic statements about "sample size" or "generalizability" (generic = lower quality).

**Phase:** Phase 2 (thesis analysis agents). Frame carefully from the start.

**Confidence:** MEDIUM -- based on LLM domain expertise limitations research and PhD defence domain knowledge

---

## Minor Pitfalls

### Pitfall 11: Rate Limiting on PubMed E-utilities

**What goes wrong:** PubMed API limits requests to 3/second without an API key or 10/second with one. When searching for a prolific opponent, the system may need to fetch abstracts for dozens of papers, triggering rate limits that cause incomplete data retrieval.

**Prevention:**
- Always require an API key for PubMed access (10 req/s vs 3 req/s)
- Use Entrez History and batch fetching: upload IDs with a single EPost, download records with batched EFetch requests
- Implement request throttling with configurable delays
- Cache all retrieved publications locally to avoid re-fetching on subsequent runs
- Schedule large retrievals with respect to NCBI guidelines (off-peak hours for very large datasets)

**Phase:** Phase 1 (opponent researcher MCP server).

**Confidence:** HIGH -- [NCBI official documentation](https://www.ncbi.nlm.nih.gov/books/NBK25497/)

---

### Pitfall 12: Token Cost Explosion from Multi-Agent Architecture

**What goes wrong:** Each agent in the pipeline consumes its own context window. With an orchestrator, opponent researcher, thesis parser, multiple analysis agents, a question predictor, and a mock defence agent -- each processing long documents -- token costs add up fast. Agent teams multiply this further, as each teammate is an independent Claude instance.

**Prevention:**
- Use subagents (not agent teams) as the default pattern. Results are summarized back to the orchestrator, saving tokens
- Implement aggressive context management: pass only relevant thesis sections to each analysis agent, not the entire thesis
- Cache and reuse intermediate results across runs. If the opponent's publications have not changed, do not re-analyze them
- Show estimated token usage before starting a full analysis run
- Offer "quick" vs "deep" analysis modes with different cost profiles

**Phase:** Phase 1 (orchestrator design). Token budgeting should be part of the architecture.

**Confidence:** HIGH -- documented in [Claude Code agent teams docs](https://code.claude.com/docs/en/agent-teams)

---

### Pitfall 13: Prompt Injection via Thesis or Opponent Paper Content

**What goes wrong:** The thesis PDF or fetched academic papers could contain text that acts as an indirect prompt injection, causing analysis agents to behave unexpectedly. While this is unlikely to be malicious in an academic context, unusual formatting, embedded code, or adversarial text could still confuse agents.

**Prevention:**
- Sanitize parsed document text before passing to agents: strip control characters, normalize whitespace, truncate unusually long paragraphs
- Use structured prompting that clearly separates instructions from document content (e.g., XML tags wrapping user content)
- Limit agent capabilities: analysis agents should not have write access to the file system or ability to make network requests beyond their designated APIs

**Phase:** Phase 1 (thesis parser and agent architecture). Structural protection.

**Confidence:** MEDIUM -- prompt injection is the #1 OWASP LLM risk ([OWASP 2025](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)), though exploitation in this context is low-probability

---

### Pitfall 14: Field-Agnostic Design That is Actually Biomedical-Specific

**What goes wrong:** The project targets field-agnostic design but builds and tests with a biomedical first user. The data sources (PubMed), analysis patterns (statistical methodology, clinical trial design), and question templates inadvertently become biomedical-specific. When a humanities or social science PhD candidate tries to use the system, it fails or produces irrelevant analysis.

**Prevention:**
- Separate data source configuration from analysis logic. The analysis agents should not hardcode assumptions about publication databases or methodology types
- Test with at least one non-biomedical thesis early (e.g., computer science or humanities)
- Make the analysis dimension list configurable: biomedical theses need "statistical methodology" analysis, humanities theses need "theoretical framework coherence" analysis
- Document which features are field-specific vs. field-agnostic in the agent definitions

**Phase:** Phase 2 (analysis agents). Design for extensibility even while optimizing for biomedical.

**Confidence:** MEDIUM -- based on project requirements analysis

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Orchestrator design | Cascade failure (P2), token explosion (P12) | Validate between agents, use subagents not teams |
| Opponent researcher | Fabricated citations (P1), Google Scholar dependency (P4), rate limits (P11) | API-first data, multi-source, verify everything |
| Thesis parser | PDF parsing failure (P5), context overflow (P3) | Multi-format support, section-level chunking |
| MCP architecture | Server reliability (P8), silent fallback to hallucination (P8) | Health checks, explicit error paths, no silent fallback |
| Thesis analysis agents | Lost-in-the-middle (P3), overconfident methodology critique (P10), field bias (P14) | Section-level analysis, confidence levels, prep framing |
| Question prediction | Generic questions (P6), cascade from bad upstream data (P2) | Require opponent+thesis citations per question, quality filter |
| Dynamic agents | Unreliable generation (P9), prompt injection (P13) | Templates with fill-in, fixed agents first, sandboxed capabilities |
| Mock defence | All upstream pitfalls compound here | Only as good as the weakest upstream agent |

---

## Sources

- [Why Do Multi-Agent LLM Systems Fail? (ICLR 2025)](https://arxiv.org/abs/2503.13657) -- multi-agent failure taxonomy
- [Claude Code Agent Teams Documentation](https://code.claude.com/docs/en/agent-teams) -- official limitations
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) -- context window attention degradation
- [ChatGPT Fabricated References Study](https://studyfinds.org/chatgpts-hallucination-problem-fabricated-references/) -- citation hallucination rates
- [JMIR Citation Fabrication Study](https://mental.jmir.org/2025/1/e80371) -- domain-specific hallucination analysis
- [OmniDocBench (CVPR 2025)](https://openaccess.thecvf.com/content/CVPR2025/papers/Ouyang_OmniDocBench_Benchmarking_Diverse_PDF_Document_Parsing_with_Comprehensive_Annotations_CVPR_2025_paper.pdf) -- PDF parsing benchmarks
- [NCBI E-utilities Documentation](https://www.ncbi.nlm.nih.gov/books/NBK25497/) -- PubMed API rate limits
- [Real Faults in MCP Software Taxonomy](https://arxiv.org/html/2603.05637v1) -- MCP reliability issues
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) -- prompt injection risks
- [ScrapingBee Google Scholar Analysis](https://www.scrapingbee.com/blog/best-google-scholar-api/) -- Google Scholar API limitations
- [Context Window Overflow Solutions](https://redis.io/blog/context-window-overflow/) -- chunking and context management
- [Trends in LLM-Generated Citations on arXiv](https://spylab.ai/blog/hallucinations/) -- academic hallucination tracking
