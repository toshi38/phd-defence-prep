import { describe, it, expect, vi, beforeEach } from "vitest";
import { formatProfileMarkdown, writeOpponentProfile } from "./writer.js";
import type { OpponentProfile } from "./types.js";
import * as fs from "fs";

vi.mock("fs", () => ({
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

/**
 * Build a complete OpponentProfile fixture for testing.
 */
function makeProfile(overrides?: Partial<OpponentProfile>): OpponentProfile {
  return {
    name: "Prof. Jane Smith",
    slug: "prof-jane-smith",
    institution: "MIT",
    orcid: "0000-0002-1825-0097",
    bio: "A leading researcher in computational linguistics and NLP.",
    currentPositions: ["Professor of Computer Science, MIT"],
    researchThemes: [
      {
        name: "Natural Language Processing",
        description: "Research on transformer architectures and LLMs.",
        representativePapers: ["10.1234/nlp-paper"],
      },
      {
        name: "Computational Linguistics",
        description: "Formal grammar models applied to modern language processing.",
        representativePapers: [],
      },
    ],
    methodologicalPreferences: [
      "Large-scale corpus analysis",
      "Controlled ablation studies",
    ],
    publications: [
      {
        title: "Transformers for Text Classification",
        authors: ["Jane Smith", "John Doe"],
        year: 2023,
        doi: "10.1234/ttc",
        pmid: "98765432",
        arxivId: null,
        abstract: "We present a novel transformer-based approach...",
        venue: "ACL 2023",
        source: ["semantic_scholar"],
        citationCount: 42,
      },
      {
        title: "Grammar Models Revisited",
        authors: ["Jane Smith"],
        year: 2021,
        doi: null,
        pmid: null,
        arxivId: "2101.12345",
        abstract: null,
        venue: "EMNLP 2021",
        source: ["orcid"],
        citationCount: null,
      },
    ],
    totalFound: 2,
    thesisRelevantPapers: [
      {
        publication: {
          title: "Transformers for Text Classification",
          authors: ["Jane Smith", "John Doe"],
          year: 2023,
          doi: "10.1234/ttc",
          pmid: "98765432",
          arxivId: null,
          abstract: "We present a novel transformer-based approach...",
          venue: "ACL 2023",
          source: ["semantic_scholar"],
          citationCount: 42,
        },
        relevantToSections: ["Chapter 3: Methodology", "Chapter 5: Results"],
        relevanceReason:
          "Uses similar transformer architecture to the thesis approach.",
      },
    ],
    uncitedRelevantPapers: [
      {
        publication: {
          title: "Grammar Models Revisited",
          authors: ["Jane Smith"],
          year: 2021,
          doi: null,
          pmid: null,
          arxivId: "2101.12345",
          abstract: null,
          venue: "EMNLP 2021",
          source: ["orcid"],
          citationCount: null,
        },
        relevantToSections: ["Chapter 2: Literature Review"],
        relevanceReason:
          "Proposes an alternative grammar model relevant to the thesis literature review.",
        suggestedImportance: "high",
        whyItMatters:
          "The opponent may question why this alternative approach was not discussed.",
      },
    ],
    sourcesUsed: ["semantic_scholar", "orcid"],
    sourcesFailed: ["pubmed"],
    sourceWarnings: ["PubMed skipped: no NCBI API key configured"],
    researchedAt: "2026-03-16T12:00:00Z",
    publicationCap: 50,
    ...overrides,
  };
}

describe("formatProfileMarkdown", () => {
  it("produces markdown with H1 heading containing opponent name", () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("# Opponent Profile: Prof. Jane Smith");
  });

  it('includes "## Biography" section with bio text and current positions', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Biography");
    expect(md).toContain(
      "A leading researcher in computational linguistics and NLP."
    );
    expect(md).toContain("Professor of Computer Science, MIT");
  });

  it('includes "## Research Themes" section with theme names and descriptions', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Research Themes");
    expect(md).toContain("Natural Language Processing");
    expect(md).toContain(
      "Research on transformer architectures and LLMs."
    );
    expect(md).toContain("Computational Linguistics");
  });

  it('includes "## Methodological Preferences" section as bullet list', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Methodological Preferences");
    expect(md).toContain("- Large-scale corpus analysis");
    expect(md).toContain("- Controlled ablation studies");
  });

  it('includes "## Thesis-Relevant Publications" with relevance reasons', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Thesis-Relevant Publications");
    expect(md).toContain("Transformers for Text Classification");
    expect(md).toContain("Chapter 3: Methodology");
    expect(md).toContain(
      "Uses similar transformer architecture to the thesis approach."
    );
  });

  it('includes "## Uncited Relevant Papers" with importance and reasons', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Uncited Relevant Papers");
    expect(md).toContain("Grammar Models Revisited");
    expect(md).toContain("high");
    expect(md).toContain("Chapter 2: Literature Review");
    expect(md).toContain(
      "The opponent may question why this alternative approach was not discussed."
    );
  });

  it('includes "## Full Publication List" with all publications', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Full Publication List");
    expect(md).toContain("Transformers for Text Classification");
    expect(md).toContain("Grammar Models Revisited");
    expect(md).toContain("2 publications found");
  });

  it('includes "## Data Sources" section noting used and failed sources', () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("## Data Sources");
    expect(md).toContain("semantic_scholar");
    expect(md).toContain("pubmed");
  });

  it("handles profile with no bio gracefully", () => {
    const md = formatProfileMarkdown(makeProfile({ bio: null }));
    expect(md).toContain("No biography available.");
  });

  it("handles empty uncited papers list", () => {
    const md = formatProfileMarkdown(
      makeProfile({ uncitedRelevantPapers: [] })
    );
    expect(md).toContain("## Uncited Relevant Papers");
    expect(md).toContain("No uncited relevant papers found.");
  });

  it("includes DOI links where available", () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("https://doi.org/10.1234/ttc");
  });

  it("includes PMID links where available", () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("https://pubmed.ncbi.nlm.nih.gov/98765432");
  });

  it("includes source warnings when present", () => {
    const md = formatProfileMarkdown(makeProfile());
    expect(md).toContain("PubMed skipped: no NCBI API key configured");
  });
});

describe("writeOpponentProfile", () => {
  const mockMkdirSync = vi.mocked(fs.mkdirSync);
  const mockWriteFileSync = vi.mocked(fs.writeFileSync);

  beforeEach(() => {
    mockMkdirSync.mockReset();
    mockWriteFileSync.mockReset();
  });

  it("creates the opponent directory with recursive option", () => {
    const profile = makeProfile();

    const result = writeOpponentProfile(profile, "/project");

    expect(result.success).toBe(true);
    expect(mockMkdirSync).toHaveBeenCalledWith(
      expect.stringContaining("prof-jane-smith"),
      { recursive: true }
    );
  });

  it("writes opponent-profile.md with formatted markdown", () => {
    const profile = makeProfile();
    writeOpponentProfile(profile, "/project");

    const mdCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" && (call[0] as string).endsWith("opponent-profile.md")
    );
    expect(mdCall).toBeDefined();
    expect(mdCall![1]).toContain("# Opponent Profile: Prof. Jane Smith");
  });

  it("writes opponent-profile.json with JSON.stringify(profile, null, 2)", () => {
    const profile = makeProfile();
    writeOpponentProfile(profile, "/project");

    const jsonCall = mockWriteFileSync.mock.calls.find(
      (call) =>
        typeof call[0] === "string" &&
        (call[0] as string).endsWith("opponent-profile.json")
    );
    expect(jsonCall).toBeDefined();
    const parsed = JSON.parse(jsonCall![1] as string);
    expect(parsed.name).toBe("Prof. Jane Smith");
    expect(parsed.slug).toBe("prof-jane-smith");
  });

  it("returns success with correct paths", () => {
    const profile = makeProfile();
    const result = writeOpponentProfile(profile, "/project");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.paths.markdown).toContain("opponent-profile.md");
      expect(result.paths.json).toContain("opponent-profile.json");
      expect(result.paths.directory).toContain("prof-jane-smith");
    }
  });

  it("returns error when filesystem operation throws", () => {
    mockMkdirSync.mockImplementation(() => {
      throw new Error("Permission denied");
    });

    const profile = makeProfile();
    const result = writeOpponentProfile(profile, "/project");

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Permission denied");
    }
  });
});
