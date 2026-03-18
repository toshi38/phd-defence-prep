# PhD Defence Prep

A multi-agent system for [Claude Code](https://code.claude.com/) and [OpenCode](https://opencode.ai/) that predicts an opponent's most likely PhD defence questions by mapping the intersection between their research expertise and your thesis. Configure your thesis and opponent details, and the system researches publications, analyzes your thesis for weaknesses and overlaps, and generates predicted questions with preparation materials.

## How It Works

1. **Configure** -- Provide your thesis file path and opponent details (name, institution, ORCID, known papers)
2. **Research** -- The system researches each opponent's publications and areas of expertise
3. **Analyze** -- Your thesis is analyzed for methodology, literature gaps, logical vulnerabilities, and overlap with opponent research
4. **Prepare** -- Predicted questions are generated with suggested responses and preparation materials
5. **Practice** -- Interactive mock defence sessions with real-time evaluation and feedback

> All steps are available now. Run `/defence-prep:prepare` to execute the full pipeline automatically, then `/defence-prep:mock-defence` to practice with a mock defence session.

## Getting Started

### Prerequisites

- [Claude Code CLI](https://code.claude.com/) (`claude`) or [OpenCode CLI](https://opencode.ai/) (`opencode`)
- [Node.js](https://nodejs.org/) 20.16+ (for config validation utilities)
- [Git](https://git-scm.com/) (to clone the repository)

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/phd-defence-prep.git
cd phd-defence-prep
npm install
```

### Quick Start

**Option A: Guided Setup (recommended for first-time users)**

```bash
# Start Claude Code with the plugin loaded
claude --plugin-dir .

# Then run the guided setup
/defence-prep:setup
```

The setup wizard will walk you through configuring your thesis path, opponent details, and optional API keys.

**Option B: Manual Configuration**

```bash
cp defence-config.example.yaml defence-config.yaml
# Edit defence-config.yaml with your details
```

Minimum required: set `thesis.path` to your thesis file and add at least one opponent with `name` and `role: primary`.

## Configuration

### Config File

The configuration file is `defence-config.yaml` at the project root. Here is a minimal example:

```yaml
thesis:
  path: ./my-thesis.pdf
opponents:
  - name: "Prof. Jane Smith"
    role: primary
```

### Required Fields

| Field | Description |
|-------|-------------|
| `thesis.path` | Path to your thesis file (PDF, markdown, LaTeX, or Word) |
| `opponents[].name` | Full name of each examiner |
| `opponents[].role` | At least one must be `"primary"` (deeper research). Others can be `"secondary"` |

### Optional Fields

| Field | Description |
|-------|-------------|
| `thesis.format` | File format (auto-detected from extension): `pdf`, `markdown`, `latex`, `docx` |
| `thesis.title` | Thesis title (auto-extracted if not provided) |
| `thesis.field` | Academic discipline (helps tailor analysis) |
| `opponents[].institution` | Opponent's institution |
| `opponents[].orcid` | ORCID identifier (format: `XXXX-XXXX-XXXX-XXXX`) |
| `opponents[].links` | Profile URLs (Google Scholar, institutional page) |
| `opponents[].known_papers` | Specific papers to analyze (DOIs or titles) |
| `api_keys.ncbi_api_key` | PubMed API key for enhanced search ([get one free](https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/)) |
| `api_keys.semantic_scholar_api_key` | Semantic Scholar API key ([get one free](https://www.semanticscholar.org/product/api)) |

### Full Example

See `defence-config.example.yaml` for a fully annotated example with all fields documented inline.

## Available Commands

| Command | Description | Status |
|---------|-------------|--------|
| `/defence-prep:setup` | Guided configuration setup | Available |
| `/defence-prep:status` | Show config and pipeline status | Available |
| `/defence-prep:validate` | Deep validation of config, files, and MCP servers | Available |
| `/defence-prep:prepare` | Run the full preparation pipeline | Available |
| `/defence-prep:mock-defence` | Start an interactive mock defence session | Available |

## Using with OpenCode

OpenCode reads skills from `.claude/skills/` but does not support plugin namespacing. Commands use hyphens instead of colons:

| Claude Code | OpenCode |
|-------------|----------|
| `/defence-prep:setup` | `/defence-prep-setup` |
| `/defence-prep:status` | `/defence-prep-status` |
| `/defence-prep:validate` | `/defence-prep-validate` |
| `/defence-prep:prepare` | `/defence-prep-prepare` |
| `/defence-prep:mock-defence` | `/defence-prep-mock-defence` |

All functionality is identical; only the command names differ.

```bash
# Start OpenCode in the project directory
opencode

# Then run the guided setup
/defence-prep-setup
```

## Output Directory

The system creates a `.defence/` directory in the project root (gitignored by default). This is where all preparation output is stored.

**Structure:**

```
.defence/
  thesis/              # Parsed thesis content and analysis
  opponent/            # Opponent research profiles
  analysis/            # Methodology, literature, logic, and overlap analyses
  mock-sessions/       # Recorded mock defence sessions
    {date}-{seq}/      #   Per-session folder (transcript, summary, report card)
    progress.md        #   Cumulative progress across all sessions
  status.json          # Pipeline state tracking
```

To track output in git, remove `.defence/` from `.gitignore`.

## Thesis Parsing

The system parses your thesis into section-level chunks for analysis.

### Supported Formats

| Format | Extensions | Status |
|--------|-----------|--------|
| PDF | `.pdf` | Supported |
| Markdown | `.md`, `.markdown` | Supported |
| LaTeX | `.tex` | Coming in v2 |
| Word | `.docx` | Coming in v2 |

Format is auto-detected from the file extension. You can also set `thesis.format` explicitly in your config.

### What Gets Parsed

- **Section structure** -- chapters, sections, and sub-sections are detected and organized hierarchically
- **Tables** -- converted to markdown format for analysis
- **Footnotes** -- preserved and linked to their sections
- **Images** (PDF only) -- extracted as PNG files for multimodal analysis
- **References** -- extracted into a separate file for literature gap analysis

### Parsed Output

After parsing, find your structured thesis in `.defence/thesis/`:

| File | Description |
|------|-------------|
| `thesis.json` | Complete parsed structure (canonical data for agents) |
| `thesis-structure.md` | Table of contents with section hierarchy |
| `references.json` | Extracted bibliography entries |
| `references.md` | Human-readable reference list |
| `01-introduction.md` | Individual section files for human review |
| `images/` | Extracted figures (PDF only) |

The system will update `.defence/status.json` with `thesis_parsed: true` when parsing completes successfully.

## API Keys (Optional)

The system works without API keys using free, unauthenticated academic APIs. For better results, you can optionally add:

- **PubMed (NCBI) API key** -- More reliable PubMed searches with higher rate limits. [Get one free](https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/).
- **Semantic Scholar API key** -- Higher rate limits for broader academic search. [Get one free](https://www.semanticscholar.org/product/api).

Add keys during guided setup (`/defence-prep:setup`) or directly in `defence-config.yaml` under `api_keys:`.

## MCP Servers (Optional)

[MCP (Model Context Protocol)](https://modelcontextprotocol.io/) servers give the system access to academic databases for opponent research. The project ships with two pre-configured servers that the research agent automatically discovers and uses.

### Pre-configured Servers

| Server | Purpose | Requires | Install |
|--------|---------|----------|---------|
| [Academix](https://github.com/xingyulu23/Academix) | Semantic Scholar, OpenAlex, arXiv, DBLP, CrossRef | `uv` or `uvx` ([install uv](https://docs.astral.sh/uv/getting-started/installation/)) | `uv tool install academix` |
| [@cyanheads/pubmed-mcp-server](https://github.com/cyanheads/pubmed-mcp-server) | PubMed E-utilities | Node.js (uses `npx`) + NCBI API key | Runs automatically via `npx` |

### Setup

Both servers are configured in `.mcp.json` at the project root. No manual configuration is needed unless you want to add custom servers.

**Academix** requires `uv` to be installed:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
uv tool install academix
```

**PubMed** requires the `NCBI_API_KEY` environment variable to be set:

```bash
export NCBI_API_KEY=your_key_here
```

Get a free NCBI API key at [NCBI API Keys](https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/).

**Semantic Scholar API key** is optional but recommended for higher rate limits:

```bash
export SEMANTIC_SCHOLAR_API_KEY=your_key_here
```

Get a free key at [Semantic Scholar API](https://www.semanticscholar.org/product/api).

The system works without either MCP server but results are limited to ORCID data only.

### Adding Custom MCP Servers

You can add field-specific data sources by adding entries to `.mcp.json`. The research agent automatically discovers and uses all available MCP tools.

**Example: Adding a chemistry database MCP server**

```json
{
  "mcpServers": {
    "academix": { "..." : "..." },
    "pubmed": { "..." : "..." },
    "chemistry-db": {
      "command": "npx",
      "args": ["-y", "chemistry-mcp-server@latest"],
      "env": {
        "CHEM_API_KEY": "${CHEM_API_KEY}"
      }
    }
  }
}
```

The research agent will discover the new server's tools on its next run and use them alongside the existing sources. No code changes are needed.

### Troubleshooting

- If Academix fails to start, try `uv tool install academix` first to ensure it is installed
- If PubMed returns no results, verify your NCBI API key is set in your shell environment (`echo $NCBI_API_KEY`)

## Thesis Analysis

The system analyzes your thesis from four complementary perspectives, producing structured critiques that identify areas an opponent would likely probe during the defence. Each analysis agent reads the parsed thesis and opponent profile, then writes section-referenced findings with severity ratings, direct quotes, and specific recommendations.

### Analysis Agents

| Agent | What It Analyzes | Output Location |
|-------|-----------------|-----------------|
| Methodology Analyst | Statistical issues, design gaps, missing controls, sampling concerns | `.defence/analysis/methodology/` |
| Literature Analyst | Uncited papers, outdated references, missing opponent citations, coverage gaps | `.defence/analysis/literature/` |
| Logic Analyst | Unsupported claims, weak conclusions, unstated assumptions, logical fallacies | `.defence/analysis/logic/` |
| Overlap Analyst | Opponent research themes vs thesis chapters, high-risk intersection areas | `.defence/analysis/overlap/` |

### Prerequisites

Analysis requires a parsed thesis (`.defence/thesis/thesis.json`) and at least one opponent profile (`.defence/opponent/{name}/opponent-profile.json`). Run thesis parsing and opponent research first.

### Output Format

Each analysis produces two files:

- `{type}-analysis.json` -- structured data consumed by the question prediction agent (Phase 5)
- `{type}-analysis.md` -- human-readable critique for direct review

For example, the methodology analysis produces `methodology-analysis.json` and `methodology-analysis.md` in `.defence/analysis/methodology/`.

### Interpreting Results

- Findings are ranked by severity (critical > major > minor) and confidence (high > medium > low)
- Each finding references specific thesis sections and includes direct quotes
- The overlap analysis highlights which chapters are most likely to draw opponent scrutiny
- High-risk areas in the overlap matrix are where preparation time should be concentrated

Analysis agents are invoked by the preparation pipeline (`/defence-prep:prepare`). They can also be run individually for focused analysis.

## Question Prediction

After thesis analysis, the system synthesizes all upstream data to predict opponent-specific defence questions.

**What it does:**
- Reads thesis content, opponent profile, and all four analysis outputs
- Generates 15-30 predicted questions specific to the intersection of your thesis and the opponent's expertise
- Categorizes questions by type: methodology, literature, contribution, limitations, future work
- Prioritizes questions by likelihood (very likely, likely, possible) based on overlap strength and weakness severity
- Produces preparation guidance for each question (key points, evidence to reference, traps to avoid)
- Generates a separate suggested responses document for when you get stuck

**Agent:**

| Agent | Input | Output |
|-------|-------|--------|
| `question-predictor` | thesis.json, opponent profile, 4 analysis JSONs | Predicted questions + suggested responses |

**Prerequisites:** Thesis must be parsed, opponent must be researched, and all four analyses must be complete.

**Output files:**

| File | Purpose |
|------|---------|
| `.defence/analysis/questions/predicted-questions.json` | Canonical questions data (for downstream agents) |
| `.defence/analysis/questions/predicted-questions.md` | Human-readable questions with preparation guidance |
| `.defence/analysis/questions/suggested-responses.json` | Canonical responses data |
| `.defence/analysis/questions/suggested-responses.md` | Model answers (consult after self-preparation) |

**How to use the output:**

1. Start with `predicted-questions.md` -- review each question and its preparation guidance
2. Practice answering each question yourself, using the key points and evidence references as guides
3. Only consult `suggested-responses.md` after you have attempted your own answer
4. Focus your preparation time on "very likely" questions first, then "likely," then "possible"

## Running the Preparation Pipeline

The preparation pipeline coordinates all stages automatically. Run it with a single command:

```
/defence-prep:prepare
```

The pipeline executes these stages in order:

1. **Config validation** -- Verifies your `defence-config.yaml` is valid
2. **Thesis parsing** -- Parses your thesis into structured sections
3. **Opponent research** -- Researches each opponent's publications and expertise
4. **Analysis** -- Runs four parallel analyses (methodology, literature, logic, overlap)
5. **Question prediction** -- Generates predicted questions with preparation materials

### Incremental Execution

The pipeline is incremental. It detects what has already been completed and only runs missing stages. You can safely run `/defence-prep:prepare` multiple times -- it will pick up where it left off.

This is useful when:
- A previous run was interrupted
- You updated your config with a new opponent
- You want to re-run after updating your thesis

### Checking Status

To see what has been completed without running anything:

```
/defence-prep:status
```

### Output Files

After a complete pipeline run, your preparation materials are in `.defence/`:

| File | Description |
|------|-------------|
| `thesis/thesis.json` | Parsed thesis structure (sections, metadata, references) |
| `opponent/{name}/opponent-profile.json` | Opponent research profile with publications and themes |
| `analysis/methodology/methodology-analysis.json` | Methodology critique findings |
| `analysis/literature/literature-analysis.json` | Literature gap analysis |
| `analysis/logic/logic-analysis.json` | Logical weakness analysis |
| `analysis/overlap/overlap-analysis.json` | Opponent-thesis overlap mapping |
| `analysis/questions/predicted-questions.md` | Predicted questions with preparation guidance |
| `analysis/questions/suggested-responses.md` | Model answers (consult when ready) |
| `analysis/dynamic/` | Dynamic specialist analysis (if generated) |

Each JSON file has a corresponding `.md` file for human-readable review.

## Dynamic Agents

The system can generate specialized analysis agents tailored to your thesis's specific topics and methods. While the four base analysis agents (methodology, literature, logic, overlap) provide broad coverage, dynamic agents go deeper on thesis-specific topics that a domain-expert opponent would probe.

### How It Works

1. **Topic Detection** -- The system reads your parsed thesis and existing analysis findings to identify topics requiring specialist critique (e.g., specific statistical methods, theoretical frameworks, interdisciplinary bridges)
2. **Prompt Generation** -- For each detected topic, a specialized agent prompt is generated from a base template, customized with your thesis context and opponent expertise
3. **Agent Execution** -- Each generated agent analyzes your thesis from its specialist perspective, producing findings that integrate with the existing analysis output

Dynamic agents are **optional and additive** -- the base analysis pipeline works without them. They run as part of `/defence-prep:prepare` when the base analysis is complete.

### What Gets Detected

The system looks for:

- **Specific methods** -- Named statistical or analytical methods (e.g., Bayesian inference, structural equation modeling, grounded theory)
- **Theoretical frameworks** -- Named frameworks or models used in the thesis (e.g., Activity Theory, TAM, Actor-Network Theory)
- **Interdisciplinary bridges** -- Cross-discipline concept translations or methodology combinations
- **Domain techniques** -- Field-specific techniques that require specialist knowledge to critique

Topics must be specific and substantive -- generic concepts like "research methodology" do not qualify. The system caps at 5 specialized agents maximum.

### Output

Dynamic agent output appears in `.defence/analysis/dynamic/`:

```
.defence/analysis/dynamic/
  topics-detected.json          # Detected topics with rationale
  generated-agents/             # Generated specialist agent prompts
    {topic-slug}.md             # Each generated prompt (inspectable)
    {topic-slug}.meta.json      # Generation metadata
  results/                      # Specialist analysis output
    {topic-slug}/
      dynamic-analysis.json     # Findings (BaseFinding format with DYNA- prefix)
      dynamic-analysis.md       # Human-readable specialist critique
```

Dynamic findings use the same format as base analysis findings (with a `DYNA-` ID prefix), so they integrate seamlessly with the question prediction pipeline.

### Base Templates

Three templates cover common specialization patterns:

| Template | Use Case | Example |
|----------|----------|---------|
| Methodology deep-dive | Specific analytical methods | Bayesian MCMC convergence diagnostics |
| Theoretical framework | Named frameworks and models | TAM construct validity |
| Interdisciplinary | Cross-discipline bridges | CS thesis using psychology frameworks |

Generated prompts are written to disk and can be reviewed or edited before execution.

## Mock Defence

Practice your defence with an interactive mock session where the system plays examiner, calibrated to your opponent's research profile.

### Starting a Session

```
/defence-prep:mock-defence
```

The system will:
1. Verify the preparation pipeline is complete (run `/defence-prep:prepare` first if needed)
2. Load your opponent's profile and predicted questions
3. Ask how many questions you want to practice (default: 10)
4. Begin the Q&A session with questions ordered by likelihood

### During the Session

For each question, the examiner:
- Frames the question from the opponent's research perspective
- Waits for your free-form answer
- Evaluates your answer on four dimensions: completeness, accuracy, specificity, and self-awareness
- Asks follow-up questions if your answer is incomplete or raises new threads
- Offers to show the model answer after evaluation

**Controls:**
- Say **"skip"** to move to the next question (skipped questions come back for a second pass at the end)
- Say **"move on"** to end follow-up questions on the current topic
- The session saves progress after each question, so you can resume if interrupted

### Resuming a Session

If you have an unfinished session, running `/defence-prep:mock-defence` will offer to resume where you left off or start fresh.

### Session Output

Each session creates files in `.defence/mock-sessions/{date}-{seq}/`:

| File | Description |
|------|-------------|
| `transcript.md` | Full Q&A transcript with questions, your answers, and evaluations |
| `summary.md` | Session summary with strong areas, weak areas, and recommended study focus |
| `report-card.md` | Skipped questions and areas where you moved on -- topics to revisit |

A cumulative `progress.md` in `.defence/mock-sessions/` tracks progress across all sessions.

### Tips

- Start with a shorter session (5 questions) to get comfortable with the format
- Focus on "very likely" questions first -- these are the highest priority
- Review your report card between sessions to target weak areas
- Try answering without looking at preparation guidance first, then compare

## Development

- Running tests: `npm test`
- Type checking: `npm run typecheck`
- Config schema: `src/config/schema.ts`

## License

TBD
