# Technology Stack

**Project:** PhD Defence Prep
**Researched:** 2026-03-16

## Architecture Note: This Is Not a Traditional Application

This project is **not** a web app, CLI app, or library. It is a **Claude Code / OpenCode meta-repository** -- a collection of agent definitions (sub-agents), skills (slash commands), MCP server configurations, and CLAUDE.md memory files that orchestrate LLM-driven workflows. The "application" is the agent system itself.

The stack therefore has two distinct layers:

1. **Agent Layer** -- Markdown files, YAML frontmatter, and CLAUDE.md configuration that define agents, skills, and orchestration logic. This is the primary product.
2. **MCP Server Layer** -- TypeScript/Node.js MCP servers that provide tools to the agents (PDF parsing, academic API access, document analysis). These are supporting infrastructure.

## Recommended Stack

### Agent Runtime (Primary)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Claude Code | Latest | Primary agent runtime | The project is built for Claude Code. Sub-agents, skills, hooks, MCP servers, and CLAUDE.md are all native features. Supports Opus, Sonnet, and Haiku model routing per agent. **HIGH confidence** |
| OpenCode | Latest | Secondary agent runtime | Cross-compatible with Claude Code via shared `.claude/skills/`, `.claude/agents/`, and MCP standards. Reads SKILL.md from both `.opencode/` and `.claude/` directories. Skills use the Agent Skills open standard (`agentskills.io`). **HIGH confidence** |

**Rationale:** Both tools consume the same SKILL.md format and MCP servers. The project should use `.claude/` directory conventions as the canonical location, which both Claude Code and OpenCode discover. OpenCode additionally reads `.opencode/` but falls back to `.claude/` -- so a single set of files serves both runtimes.

### Agent Definitions

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Sub-agent Markdown files | N/A | Define specialized agents | `.claude/agents/*.md` with YAML frontmatter. Each agent gets its own context window, tool restrictions, model selection, and system prompt. Claude Code spawns them via the Agent tool (formerly Task tool, renamed in v2.1.63). **HIGH confidence** |
| Skills (Slash Commands) | N/A | Define reusable workflows | `.claude/skills/*/SKILL.md` with YAML frontmatter. Replaces legacy `.claude/commands/` (still supported). Skills can be user-invoked (`/skill-name`), model-invoked, or both. Support `context: fork` for sub-agent execution. **HIGH confidence** |
| CLAUDE.md | N/A | Persistent memory and project instructions | Root-level `CLAUDE.md` plus per-agent memory directories (`.claude/agent-memory/`). The orchestrator agent's institutional knowledge lives here. **HIGH confidence** |

### MCP Servers (Supporting Infrastructure)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@modelcontextprotocol/sdk` | ^1.27 | Build custom MCP servers | The official TypeScript SDK for MCP. Provides `McpServer` class, `StdioServerTransport`, and tool/resource/prompt registration. Used to build project-specific tools (thesis parser, config manager). **HIGH confidence** -- [npm](https://www.npmjs.com/package/@modelcontextprotocol/sdk), [GitHub](https://github.com/modelcontextprotocol/typescript-sdk) |
| `zod` | ^3.24 | Input validation for MCP tools | Required by the MCP SDK for tool parameter schemas. Used in every `server.tool()` definition. **HIGH confidence** |
| TypeScript | ^5.7 | MCP server language | Type safety for MCP server development. The SDK is TypeScript-first. **HIGH confidence** |
| Node.js | >=20.16 | MCP server runtime | Required minimum for pdf-parse v2 and the MCP SDK. Use LTS (22.x recommended). **HIGH confidence** |

### Existing MCP Servers (Use, Don't Build)

| Server | Source | Purpose | Why This One |
|--------|--------|---------|--------------|
| `@cyanheads/pubmed-mcp-server` | [GitHub](https://github.com/cyanheads/pubmed-mcp-server) | PubMed search, fetch, citation, related articles, MeSH lookup | TypeScript, 7 tools, full NCBI E-utilities integration, installable via `npx -y @cyanheads/pubmed-mcp-server@latest`. Supports configurable rate limiting. v2.1.5. **HIGH confidence** |
| `blazickjp/arxiv-mcp-server` | [GitHub](https://github.com/blazickjp/arxiv-mcp-server) | arXiv paper search and retrieval | Python-based, 4 tools (search, download, list, read). Install via `uv tool install arxiv-mcp-server`. Actively maintained. **MEDIUM confidence** -- Python dependency in a TypeScript project, but runs as a separate stdio process so it does not matter. |
| Semantic Scholar MCP Server | [GitHub](https://github.com/JackKuo666/semanticscholar-MCP-Server) | Cross-database academic search, citation networks, author lookup | Covers papers not in PubMed/arXiv. Free API (1000 req/s unauthenticated, higher with API key). Provides citation network traversal -- critical for mapping opponent research. **MEDIUM confidence** -- several implementations exist; evaluate `JackKuo666` and `FujishigeTemma` versions. |

**What NOT to use as an existing server:**
- Google Scholar MCP servers based on scraping -- Google Scholar has no official API and actively blocks scrapers. Rate limits will break the workflow. Use Semantic Scholar instead, which aggregates Google Scholar data legally.

### Document Parsing Libraries (For Custom MCP Server)

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `pdf-parse` | ^2.4 | PDF text extraction | Pure TypeScript (v2 rewrite), cross-platform, supports Node 20+. Use `extractText()` for thesis content. Most popular PDF parser (30M+ weekly downloads at v1, v2 is the TypeScript rewrite). **HIGH confidence** -- [npm](https://www.npmjs.com/package/pdf-parse) |
| `mammoth` | ^1.12 | Word (.docx) to text/markdown | `extractRawText()` for plain text, `convertToMarkdown()` for structured content. Battle-tested, actively maintained (last publish 3 days ago as of research date). **HIGH confidence** -- [npm](https://www.npmjs.com/package/mammoth) |
| `latex-utensils` | ^6.2 | LaTeX to AST to text | TypeScript-native LaTeX parser producing AST. Walk the AST to extract text content, stripping commands. Handles BibTeX too. Used by VS Code LaTeX Workshop extension -- well-maintained. **MEDIUM confidence** -- LaTeX parsing is inherently lossy; complex documents may need fallback to `detex` via shell. |
| `unpdf` | ^1.4 | Alternative/fallback PDF parser | Modern, TypeScript-first, works across all JS runtimes. Good fallback if `pdf-parse` struggles with specific PDFs. **MEDIUM confidence** -- [npm](https://www.npmjs.com/package/unpdf) |

### Configuration System

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| YAML (file format) | N/A | User configuration files | Per PROJECT.md: "Config system -- structured YAML/JSON recommended." YAML is more human-friendly than JSON for manual editing by PhD candidates. **HIGH confidence** |
| `js-yaml` | ^4.1 | YAML parsing/serialization | 24K+ dependents, YAML 1.2 compliant, fast. Install `@types/js-yaml` for TypeScript. **HIGH confidence** -- [npm](https://www.npmjs.com/package/js-yaml) |
| `zod` | ^3.24 | Config schema validation | Already required by MCP SDK. Validate config structure, provide clear error messages for invalid configs. **HIGH confidence** |

### Academic APIs (Direct Access, No MCP)

| API | Auth | Purpose | Notes |
|-----|------|---------|-------|
| ORCID Public API | Free (no key for public data) | Researcher lookup by name/ORCID ID | Returns affiliations, publications, keywords. 10K result limit on public API. Use for opponent identification. **HIGH confidence** -- [docs](https://info.orcid.org/documentation/api-tutorials/api-tutorial-searching-the-orcid-registry/) |
| Semantic Scholar REST API | Free (optional API key for higher limits) | Paper search, author profiles, citation graphs | 1000 req/s shared unauthenticated. API key recommended for production use. **HIGH confidence** -- [docs](https://www.semanticscholar.org/product/api) |
| NCBI E-utilities | API key recommended (free) | PubMed access beyond what MCP provides | The PubMed MCP server wraps this, but direct access may be needed for specialized queries. **HIGH confidence** |

### Web Search (For Opponent Research)

| Technology | Purpose | Why |
|------------|---------|-----|
| Claude Code's built-in `WebSearch` tool | General opponent research | Already available in the agent runtime. No additional setup needed. Use for LinkedIn profiles, institutional pages, recent talks. **HIGH confidence** |
| Claude Code's built-in `WebFetch` tool | Fetch specific web pages | Already available. Use for scraping institutional profile pages, conference proceedings. **HIGH confidence** |

### Development Tooling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| TypeScript | ^5.7 | MCP server development | Type safety, modern JS features. **HIGH confidence** |
| `tsx` | ^4.x | TypeScript execution (dev) | Run `.ts` files directly without compilation. Use for MCP server development. **HIGH confidence** |
| Vitest | ^3.x | Testing MCP servers | Fast, TypeScript-native, compatible with the project's Node.js tooling. **HIGH confidence** |
| Biome | ^1.x | Linting and formatting | Fast, single-tool replacement for ESLint + Prettier. Zero-config TypeScript support. **HIGH confidence** |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| PDF parsing | `pdf-parse` v2 | `unpdf` | `pdf-parse` has broader adoption and the v2 TypeScript rewrite is mature. Keep `unpdf` as fallback. |
| PDF parsing | `pdf-parse` v2 | `pdf.js-extract` | Lower-level, requires more manual text reconstruction from glyph data. |
| Word parsing | `mammoth` | `officeParser` | `mammoth` is more focused on docx and more widely used. `officeParser` supports more formats but that breadth is unnecessary here. |
| LaTeX parsing | `latex-utensils` | `latex.js` | `latex.js` is a full LaTeX-to-HTML renderer -- overkill. We need text extraction, not rendering. |
| YAML parsing | `js-yaml` | `yaml` (eemeli) | Both are excellent. `js-yaml` is simpler and more widely used. `yaml` package is technically more compliant but the extra features are unnecessary. |
| Academic search | Semantic Scholar | Google Scholar scraping | No official Google Scholar API. Scraping is fragile and may violate ToS. Semantic Scholar aggregates the same data legally. |
| MCP SDK | `@modelcontextprotocol/sdk` | `fastmcp` | The official SDK is the standard. `fastmcp` is a wrapper that adds convenience but also adds a dependency layer. Use the official SDK directly. |
| Agent system | Claude Code sub-agents | LangGraph / CrewAI / AutoGen | This project runs inside Claude Code/OpenCode, not as a standalone application. External agent frameworks would be redundant and would not integrate with the slash command / sub-agent / MCP architecture. |
| Testing | Vitest | Jest | Vitest is faster, has native TypeScript support, and is the modern standard. Jest works but requires more configuration. |
| Linting | Biome | ESLint + Prettier | Biome is a single tool, faster, and simpler to configure. ESLint + Prettier is the legacy standard but requires more setup. |

## What NOT to Use

| Technology | Why Not |
|------------|---------|
| LangChain / LangGraph | This is not a standalone agent application. Claude Code IS the agent runtime. Adding LangChain would duplicate what the runtime already provides. |
| CrewAI / AutoGen | Same reason. The agent orchestration is handled by Claude Code's native sub-agent system. |
| Electron / React / Any UI framework | There is no UI. This is a CLI tool running inside Claude Code / OpenCode. The "interface" is the chat prompt. |
| Python (for core logic) | The MCP SDK is TypeScript-first. Python MCP servers exist (and we use one for arXiv), but core project code should be TypeScript for consistency. Python-based MCP servers are fine as external dependencies running in separate processes. |
| Puppeteer / Playwright | Web scraping is handled by Claude Code's built-in WebSearch and WebFetch tools. Adding a browser automation framework is unnecessary complexity. |
| Vector databases (Pinecone, Chroma, etc.) | Premature optimization. The thesis is a single document (not a corpus). Claude's context window (200K+ tokens) can hold most theses. If chunking is needed later, it should be a simple in-memory operation, not a vector DB. |
| `dotenv` | Claude Code passes environment variables natively to MCP servers via the `--env` flag and `.mcp.json` `env` field. No need for `.env` file management. |

## Installation

### MCP Servers (existing, configure in `.mcp.json`)

```json
{
  "mcpServers": {
    "pubmed": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@cyanheads/pubmed-mcp-server@latest"],
      "env": {
        "NCBI_API_KEY": "${NCBI_API_KEY}"
      }
    },
    "arxiv": {
      "type": "stdio",
      "command": "uvx",
      "args": ["arxiv-mcp-server"]
    }
  }
}
```

### Custom MCP Server Dependencies (for thesis parser, config manager)

```bash
# Core
npm install @modelcontextprotocol/sdk zod

# Document parsing
npm install pdf-parse mammoth latex-utensils

# Configuration
npm install js-yaml
npm install -D @types/js-yaml

# Dev dependencies
npm install -D typescript tsx vitest @biomejs/biome @types/node
```

### Agent / Skill Files (no installation needed)

```
.claude/
  agents/
    orchestrator.md          # Main orchestration agent
    opponent-researcher.md   # Mines academic databases for opponent info
    thesis-analyzer.md       # Analyzes thesis for weaknesses
    question-predictor.md    # Generates predicted defence questions
    mock-examiner.md         # Interactive mock defence agent
    guided-setup.md          # Walks users through configuration
  skills/
    prepare/SKILL.md         # Main /prepare workflow
    research-opponent/SKILL.md
    analyze-thesis/SKILL.md
    predict-questions/SKILL.md
    mock-defence/SKILL.md
    setup/SKILL.md           # Guided setup for less technical users
  agent-memory/              # Persistent memory directories per agent
CLAUDE.md                    # Project-level instructions and context
.mcp.json                    # MCP server configuration (project-scoped)
```

## Key Version Constraints

| Package | Minimum Version | Reason |
|---------|----------------|--------|
| Node.js | 20.16.0 | Required by `pdf-parse` v2 |
| `@modelcontextprotocol/sdk` | 1.27+ | Current stable, Streamable HTTP transport support |
| `zod` | 3.x | Required by MCP SDK |
| TypeScript | 5.7+ | Modern features, satisfies all library requirements |

## Sources

- [Claude Code Sub-agents Documentation](https://code.claude.com/docs/en/sub-agents) -- HIGH confidence
- [Claude Code Skills Documentation](https://code.claude.com/docs/en/skills) -- HIGH confidence
- [Claude Code MCP Documentation](https://code.claude.com/docs/en/mcp) -- HIGH confidence
- [OpenCode Agents Documentation](https://opencode.ai/docs/agents/) -- HIGH confidence
- [OpenCode Skills Documentation](https://opencode.ai/docs/skills/) -- HIGH confidence
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) -- HIGH confidence
- [@modelcontextprotocol/sdk on npm](https://www.npmjs.com/package/@modelcontextprotocol/sdk) -- HIGH confidence
- [cyanheads/pubmed-mcp-server](https://github.com/cyanheads/pubmed-mcp-server) -- HIGH confidence
- [blazickjp/arxiv-mcp-server](https://github.com/blazickjp/arxiv-mcp-server) -- MEDIUM confidence
- [Semantic Scholar API](https://www.semanticscholar.org/product/api) -- HIGH confidence
- [ORCID API Tutorial](https://info.orcid.org/documentation/api-tutorials/api-tutorial-searching-the-orcid-registry/) -- HIGH confidence
- [pdf-parse on npm](https://www.npmjs.com/package/pdf-parse) -- HIGH confidence
- [mammoth on npm](https://www.npmjs.com/package/mammoth) -- HIGH confidence
- [latex-utensils on npm](https://www.npmjs.com/package/latex-utensils) -- MEDIUM confidence
- [unpdf on npm](https://www.npmjs.com/package/unpdf) -- MEDIUM confidence
- [js-yaml on npm](https://www.npmjs.com/package/js-yaml) -- HIGH confidence
- [Understanding Claude Code's Full Stack](https://alexop.dev/posts/understanding-claude-code-full-stack/) -- MEDIUM confidence
- [Agent Skills Open Standard](https://agentskills.io) -- MEDIUM confidence
