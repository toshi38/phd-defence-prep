# Architecture Patterns

**Domain:** Multi-agent Claude Code system for PhD defence preparation
**Researched:** 2026-03-16

## Recommended Architecture

This system is a **meta-repository** that ships with base agent definitions and generates specialized agents at runtime based on thesis content and opponent research. It runs entirely within Claude Code (and Open Code) using the native subagent system, MCP servers for data access, skills for reusable workflows, and slash commands for user interaction.

The architecture follows the **orchestrator-worker pattern** documented in Anthropic's own multi-agent research system: a lead agent decomposes the preparation workflow into focused subtasks, delegates to specialized subagents that run in isolated contexts, and synthesizes their outputs into structured preparation materials.

### High-Level System Diagram

```
User
  |
  v
[Slash Commands]  (/prepare, /mock-defence, /setup, /status)
  |
  v
[Orchestrator Agent]  (.claude/agents/orchestrator.md)
  |--- reads --> [Config System]  (defence-config.yaml + CLAUDE.md)
  |--- reads --> [Thesis Cache]   (.defence/thesis/ parsed chunks)
  |
  |--- spawns --> [Opponent Researcher]        (subagent)
  |                 |--- calls --> PubMed MCP
  |                 |--- calls --> Scholar MCP
  |                 |--- calls --> Web Search
  |                 |--- writes --> .defence/opponent/
  |
  |--- spawns --> [Thesis Analyzer: Methodology]  (subagent)
  |--- spawns --> [Thesis Analyzer: Literature]   (subagent)
  |--- spawns --> [Thesis Analyzer: Logic]        (subagent)
  |--- spawns --> [Thesis Analyzer: Overlap]      (subagent)
  |                 |--- reads --> .defence/thesis/ + .defence/opponent/
  |                 |--- writes --> .defence/analysis/
  |
  |--- spawns --> [Question Predictor]           (subagent)
  |                 |--- reads --> .defence/analysis/ + .defence/opponent/
  |                 |--- writes --> .defence/questions.md
  |                 |--- writes --> .defence/responses.md (separate doc)
  |
  |--- spawns --> [Dynamic Agents]               (generated at runtime)
  |                 |--- created by orchestrator based on thesis topics
  |                 |--- e.g., "biostatistics-critic", "ethics-reviewer"
  |
  v
[Mock Defence Agent]  (.claude/agents/mock-defence.md)
  |--- reads --> .defence/questions.md
  |--- interactive Q&A with candidate
  |--- writes --> .defence/mock-sessions/
```

### Component Boundaries

| Component | Responsibility | Communicates With | Implementation |
|-----------|---------------|-------------------|----------------|
| **Slash Commands** | User entry points; parse arguments, invoke orchestrator or specific workflows | Orchestrator, Mock Defence Agent | `.claude/skills/` with `disable-model-invocation: true` |
| **Orchestrator Agent** | Coordinates the full preparation pipeline: reads config, determines what data is missing, spawns subagents in correct order, synthesizes results | All subagents, config system, file system | `.claude/agents/orchestrator.md` run via `claude --agent orchestrator` |
| **Config System** | Stores opponent info, thesis path, user preferences, MCP credentials | Read by orchestrator and all agents via file system | `defence-config.yaml` in project root + guided setup skill |
| **Thesis Parser** | Extracts and chunks thesis content from PDF/LaTeX/Word/Markdown into searchable text files | Orchestrator (invoked first), all analysis agents (read output) | Bash scripts + Claude's native PDF reading + pandoc for format conversion |
| **Opponent Researcher** | Mines academic databases and web for opponent's publications, research themes, known positions | MCP servers (PubMed, Scholar, web search), writes to `.defence/opponent/` | `.claude/agents/opponent-researcher.md` |
| **Thesis Analysis Agents** | Four parallel subagents each analyzing a different dimension of the thesis | Read thesis cache + opponent profile, write to `.defence/analysis/` | `.claude/agents/thesis-analyzer-*.md` (4 variants) |
| **Question Predictor** | Synthesizes opponent research + thesis analysis into predicted questions with talking points | Reads all `.defence/analysis/` and `.defence/opponent/`, writes questions + separate responses | `.claude/agents/question-predictor.md` |
| **Dynamic Agent Generator** | Creates topic-specific agent definitions based on discovered thesis content | Orchestrator creates `.claude/agents/` files at runtime; these are then spawned as subagents | Logic within orchestrator's system prompt |
| **Mock Defence Agent** | Interactive Q&A mode where system poses predicted questions and evaluates answers | Reads `.defence/questions.md`, interacts with user, writes session logs | `.claude/agents/mock-defence.md` |
| **Guided Setup** | Walks non-technical users through config creation via conversational Q&A | User, writes `defence-config.yaml` | `.claude/skills/setup/SKILL.md` |
| **MCP Servers** | Provide tool access to external academic databases | Called by opponent researcher and dynamic agents | Configured in `.mcp.json`; PubMed MCP pre-configured, others user-added |

### Data Flow

**Phase 1: Setup and Parsing**
```
User provides: opponent name/institution + thesis file path
  --> Config written to defence-config.yaml
  --> Thesis parsed into .defence/thesis/ (chunked markdown files)
```

**Phase 2: Research (parallelizable)**
```
Orchestrator reads config
  --> Spawns Opponent Researcher (reads MCP tools, web search)
  --> Opponent profile written to .defence/opponent/profile.md
  --> Publication list written to .defence/opponent/publications.md
  --> Research themes written to .defence/opponent/themes.md
```

**Phase 3: Analysis (parallelizable, depends on Phase 2)**
```
Orchestrator detects opponent research is complete
  --> Spawns 4 thesis analysis agents IN PARALLEL:
      - Methodology gaps agent   --> .defence/analysis/methodology.md
      - Literature gaps agent    --> .defence/analysis/literature.md
      - Logical weaknesses agent --> .defence/analysis/logic.md
      - Overlap analysis agent   --> .defence/analysis/overlap.md
  --> Optionally spawns dynamic agents for topic-specific analysis
      - e.g., biostatistics-critic --> .defence/analysis/biostatistics.md
```

**Phase 4: Synthesis (depends on Phase 3)**
```
Orchestrator detects all analyses complete
  --> Spawns Question Predictor
      - Reads all .defence/analysis/*.md + .defence/opponent/*
      - Produces .defence/questions.md (questions + talking points)
      - Produces .defence/responses.md (suggested full responses, separate file)
```

**Phase 5: Interactive Prep (on-demand)**
```
User invokes /mock-defence
  --> Mock Defence Agent reads .defence/questions.md
  --> Asks questions, evaluates answers, provides feedback
  --> Logs session to .defence/mock-sessions/YYYY-MM-DD-HHmm.md
```

**Incremental Updates:**
The orchestrator checks what data already exists in `.defence/` on each run. If opponent research is already done but analysis is missing, it skips to Phase 3. If a new opponent paper is discovered, it re-runs only the overlap analysis and question prediction. This "fetch missing data on each run" pattern is core to the design.

## Implementation Approach: Subagents (Not Agent Teams)

**Recommendation: Use subagents, not agent teams.**

Agent teams (the TeammateTool/inbox system) are experimental, disabled by default, have known limitations around session resumption, and add significant coordination overhead. They are designed for scenarios where agents need to communicate with each other and challenge each other's findings.

This system's agents do not need inter-agent communication. Each agent has a clearly scoped input (files on disk) and output (files on disk). The orchestrator coordinates sequencing. This maps perfectly to the **subagent pattern**:

- Orchestrator spawns subagents via the Agent tool
- Each subagent gets a focused prompt with explicit file paths and output format
- Subagents run in isolation, read/write to `.defence/` directory
- Orchestrator reads results and decides what to spawn next
- Up to 10 concurrent subagents supported natively

**Confidence:** HIGH -- This matches Anthropic's own multi-agent research system architecture (orchestrator + parallel subagents reporting back) and avoids experimental features.

## Patterns to Follow

### Pattern 1: File-Based Inter-Agent Communication

**What:** Agents communicate exclusively through well-structured files in `.defence/`, never through direct message passing.

**When:** Always. This is the primary coordination mechanism.

**Why:** Subagents cannot message each other. File-based communication is debuggable, resumable, and human-readable. If a run fails mid-way, the orchestrator can detect what exists and resume.

**Example directory structure:**
```
.defence/
  config.yaml                    # User configuration
  thesis/
    metadata.json                # Title, author, field, format
    chapters/
      01-introduction.md         # Parsed chapter text
      02-methods.md
      ...
    full-text.md                 # Complete thesis text (for search)
  opponent/
    profile.md                   # Name, institution, bio, research focus
    publications.md              # List of publications with abstracts
    themes.md                    # Extracted research themes and positions
    raw/                         # Cached raw data (API responses, etc.)
  analysis/
    methodology.md               # Methodology gap analysis
    literature.md                # Literature gap analysis
    logic.md                     # Logical weakness analysis
    overlap.md                   # Thesis-opponent overlap analysis
    [dynamic-topic].md           # Topic-specific analyses
  questions.md                   # Predicted questions + talking points
  responses.md                   # Suggested responses (spoiler-free separation)
  mock-sessions/
    2026-03-16-1430.md           # Mock defence session transcript
  status.json                    # Pipeline state tracking
```

### Pattern 2: Orchestrator as State Machine

**What:** The orchestrator reads `status.json` to determine pipeline state and spawns only the agents needed to advance to the next phase.

**When:** Every orchestrator invocation.

**Example:**
```json
{
  "config_loaded": true,
  "thesis_parsed": true,
  "opponent_researched": true,
  "analyses": {
    "methodology": "complete",
    "literature": "complete",
    "logic": "in_progress",
    "overlap": "pending"
  },
  "questions_generated": false,
  "last_run": "2026-03-16T14:30:00Z"
}
```

**Why:** Makes the system resumable. If the user's session drops mid-analysis, rerunning `/prepare` picks up where it left off rather than redoing everything. Also enables incremental updates -- add a new opponent paper, re-run only affected phases.

### Pattern 3: Dynamic Agent Generation via File Creation

**What:** The orchestrator analyzes thesis content and creates new `.claude/agents/*.md` files for topic-specific analysis, then spawns them as subagents.

**When:** During Phase 3, after thesis parsing reveals domain-specific topics that need specialized analysis.

**Why:** A biomedical thesis needs agents that understand p-value interpretation and clinical trial design. A computer science thesis needs agents that understand algorithmic complexity and benchmark validity. Pre-building every possible agent is impossible; generating them from thesis content is the correct approach.

**Example orchestrator logic (expressed in system prompt):**
```
After parsing the thesis, identify 2-4 domain-specific topics that warrant
specialized analysis. For each topic:

1. Create a subagent definition file at .claude/agents/dynamic-{topic}.md
2. The agent's system prompt should include:
   - The specific topic and why it matters for this defence
   - Key questions an expert in this area would ask
   - What to look for in the thesis chapters
   - How to cross-reference with the opponent's expertise
3. Spawn the agent to analyze the thesis from this angle
4. Write output to .defence/analysis/{topic}.md
```

**Implementation note:** Subagent files created during a session require a session restart to be detected by Claude Code's agent discovery. For dynamic agents within a single session, use the `--agents` CLI flag (JSON-based, session-scoped) or simply pass rich prompts to the general-purpose subagent. The recommended approach is to use the Agent tool with detailed prompts rather than writing agent files mid-session.

**Confidence:** MEDIUM -- Dynamic file-based agent creation is supported but has the session-reload caveat. Using rich prompts to the general-purpose subagent is the more reliable path.

### Pattern 4: MCP-Based Extensible Data Sources

**What:** Academic data sources are accessed through MCP servers configured in `.mcp.json`. The project ships with PubMed MCP pre-configured and documents how to add others.

**When:** During opponent research and any agent that needs to fetch external academic data.

**Example `.mcp.json`:**
```json
{
  "mcpServers": {
    "pubmedmcp": {
      "command": "uvx",
      "args": ["pubmedmcp@latest"],
      "env": {
        "UV_PRERELEASE": "allow",
        "UV_PYTHON": "3.12"
      }
    }
  }
}
```

**Extensibility:** Users add field-specific MCPs (Google Scholar, arXiv, Semantic Scholar, Wiley, etc.) to their `.mcp.json`. The opponent researcher agent's prompt instructs it to discover and use all available MCP tools. Subagents can reference MCP servers by name in their `mcpServers` frontmatter field, or they inherit from the parent session.

**Confidence:** HIGH -- MCP server scoping to subagents is a documented, stable feature.

### Pattern 5: Skills as User Entry Points

**What:** User-facing workflows are implemented as skills (`.claude/skills/`) with `disable-model-invocation: true` so they are invoked explicitly via slash commands.

**When:** For all user-initiated actions.

**Example skill structure:**
```
.claude/skills/
  prepare/
    SKILL.md          # /prepare - runs full pipeline
  mock-defence/
    SKILL.md          # /mock-defence - starts interactive Q&A
  setup/
    SKILL.md          # /setup - guided configuration
  status/
    SKILL.md          # /status - shows pipeline progress
  add-opponent-paper/
    SKILL.md          # /add-opponent-paper [url] - adds a specific paper
```

**Example `/prepare` skill:**
```yaml
---
name: prepare
description: Run the full PhD defence preparation pipeline
disable-model-invocation: true
context: fork
agent: orchestrator
argument-hint: "[--force-refresh]"
---

Run the PhD defence preparation pipeline. Check .defence/status.json to
determine what work has been completed and what remains. Execute only the
phases that are incomplete or need updating.

If $ARGUMENTS contains --force-refresh, re-run all phases from scratch.

Report progress as you go and provide a summary when complete.
```

**Confidence:** HIGH -- Skills with `context: fork` and `agent` field are documented stable features that cleanly map to this use case.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Using Agent Teams for Sequential Pipeline Work

**What:** Using the experimental TeammateTool/inbox system for what is fundamentally a sequential pipeline with parallelizable stages.

**Why bad:** Agent teams add 15x token costs, require experimental flags, have session resumption bugs, and are designed for scenarios where agents need to debate and challenge each other. This system's agents produce independent analyses that are synthesized by the orchestrator -- they do not need to communicate with each other.

**Instead:** Use subagents spawned by the orchestrator. The orchestrator handles sequencing. Parallel subagents (up to 10) handle concurrent work within a phase.

### Anti-Pattern 2: Storing State Only in Context Windows

**What:** Relying on the orchestrator's conversation context to track what work has been done.

**Why bad:** Context windows compact. Sessions end. Users restart. If the pipeline state only exists in the orchestrator's memory, every restart means redoing all work.

**Instead:** Use `status.json` and the presence/absence of files in `.defence/` as the source of truth. The orchestrator should be stateless -- it reads file state and determines next actions on every invocation.

### Anti-Pattern 3: Monolithic Agent Prompts

**What:** One massive agent that does opponent research AND thesis analysis AND question generation in a single prompt.

**Why bad:** Exceeds context window capacity. Cannot parallelize. Failures require restarting everything. No modularity for adding new analysis dimensions.

**Instead:** Decompose into focused subagents. Each agent has one job, a clear input, and a clear output format. The orchestrator handles composition.

### Anti-Pattern 4: Embedding Thesis Content in Agent Prompts

**What:** Passing the full thesis text in the subagent spawn prompt.

**Why bad:** Theses are 50,000-100,000+ words. This would immediately exhaust the context window of every subagent. The spawn prompt is the only channel from parent to subagent -- it must stay lean.

**Instead:** Parse the thesis into chunked files in `.defence/thesis/`. Subagent prompts reference file paths. Subagents use Read/Grep/Glob tools to access specific chapters or search for relevant content.

### Anti-Pattern 5: Hardcoding Academic Field Assumptions

**What:** Building biomedical-specific logic into the core agents (e.g., always checking p-values, always searching PubMed).

**Why bad:** The system should be field-agnostic. A philosophy PhD has completely different analysis needs.

**Instead:** Keep core agents field-agnostic. Use the dynamic agent generation pattern to create field-specific agents based on what the thesis content actually contains. Ship biomedical-focused template agents as examples, not requirements.

## Component Build Order (Dependencies)

The build order is dictated by which components other components depend on.

```
Phase 1: Foundation (no dependencies)
  ├── Config system (defence-config.yaml schema + loading)
  ├── CLAUDE.md project configuration
  ├── .mcp.json with PubMed MCP
  └── .defence/ directory structure

Phase 2: Thesis Processing (depends on Phase 1)
  ├── Thesis parser (PDF/LaTeX/Word/MD --> chunked markdown)
  └── Thesis metadata extraction

Phase 3: Data Acquisition (depends on Phase 1, parallel with Phase 2)
  ├── Opponent researcher agent
  └── MCP integration testing

Phase 4: Analysis Agents (depends on Phases 2 + 3)
  ├── Methodology gap analyzer
  ├── Literature gap analyzer
  ├── Logical weakness analyzer
  ├── Overlap analyzer
  └── Dynamic agent generation

Phase 5: Synthesis (depends on Phase 4)
  ├── Question predictor agent
  ├── Response generator (separate document)
  └── Orchestrator agent (ties Phases 2-5 together)

Phase 6: Interactive Features (depends on Phase 5)
  ├── Mock defence agent
  ├── /mock-defence skill
  └── Session logging

Phase 7: User Experience (can start in parallel from Phase 1)
  ├── /setup guided configuration skill
  ├── /prepare pipeline skill
  ├── /status progress reporting skill
  └── Documentation and README
```

**Key dependency insight:** The orchestrator agent should be built in Phase 5, after all subagents exist and can be tested individually. Building the orchestrator first creates a chicken-and-egg problem where you cannot test orchestration without agents to orchestrate. Build and test each subagent in isolation first, then compose them.

**Parallelization insight:** Thesis processing (Phase 2) and opponent research (Phase 3) have no dependency on each other -- only on the config. They can be built and tested independently, which maps to the runtime execution model where they also run in parallel.

## Scalability Considerations

| Concern | Single Defence | Multiple Defences | Field Adaptation |
|---------|---------------|-------------------|------------------|
| **Config** | Single `defence-config.yaml` | Multiple config files, select via argument | Config schema is field-agnostic |
| **MCP servers** | PubMed + web search | Same + field-specific MCPs | Users add MCPs to `.mcp.json` |
| **Agent definitions** | ~10 base agents | Same base agents, different dynamic agents per defence | Dynamic agents generated from thesis content |
| **Data storage** | Single `.defence/` directory | `.defence/{defence-name}/` subdirectories | Same structure regardless of field |
| **Token costs** | ~15x single chat (multi-agent) | Scales linearly per defence | Dynamic agents add per-topic cost |
| **Context window** | 1M tokens per agent (Opus 4.6) | Each subagent gets fresh 1M | Thesis chunking prevents overflow |

## Technology Decisions for Architecture

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Agent framework | Claude Code native subagents | No external framework needed; subagents, skills, and MCP are built in |
| Inter-agent communication | File-based (`.defence/` directory) | Debuggable, resumable, human-readable; subagents cannot message each other |
| User interface | Slash commands via skills | Native Claude Code pattern; discoverable via `/help` |
| Data sources | MCP servers | Extensible; users add field-specific servers without code changes |
| Config format | YAML with guided setup fallback | YAML for technical users, conversational setup for others |
| Thesis parsing | pandoc + Claude PDF reading + chunking scripts | Handles all required formats; pandoc for LaTeX/Word, native PDF support |
| State management | `status.json` + file existence checks | Stateless orchestrator; resumable after any interruption |
| Dynamic agents | Rich prompts to general-purpose subagent | More reliable than mid-session file creation; avoids session-reload caveat |

## Sources

- [Create custom subagents - Claude Code Docs](https://code.claude.com/docs/en/sub-agents) -- HIGH confidence, official documentation
- [Orchestrate teams of Claude Code sessions - Claude Code Docs](https://code.claude.com/docs/en/agent-teams) -- HIGH confidence, official documentation
- [Extend Claude with skills - Claude Code Docs](https://code.claude.com/docs/en/skills) -- HIGH confidence, official documentation
- [How we built our multi-agent research system - Anthropic Engineering](https://www.anthropic.com/engineering/multi-agent-research-system) -- HIGH confidence, Anthropic first-party
- [Claude Code Swarm Orchestration Skill](https://gist.github.com/kieranklaassen/4f2aba89594a4aea4ad64d753984b2ea) -- MEDIUM confidence, community reference
- [MCP Architecture Specification](https://modelcontextprotocol.io/specification/2025-06-18/architecture) -- HIGH confidence, official spec
- [Paper Search MCP](https://github.com/openags/paper-search-mcp) -- MEDIUM confidence, community project
- [Google Scholar MCP Server](https://github.com/JackKuo666/Google-Scholar-MCP-Server) -- MEDIUM confidence, community project
- [PubMed MCP](https://github.com/grll/pubmedmcp) -- MEDIUM confidence, already integrated in project README
- [Slash commands - Claude Code Docs](https://code.claude.com/docs/en/slash-commands) -- HIGH confidence, official documentation
- [Multi-agent orchestration for Claude Code - Shipyard](https://shipyard.build/blog/claude-code-multi-agent/) -- MEDIUM confidence, third-party analysis
- [Building Agent Teams in OpenCode](https://dev.to/uenyioha/porting-claude-codes-agent-teams-to-opencode-4hol) -- MEDIUM confidence, third-party analysis
