import { describe, it, expect } from "vitest";
import { DefenceConfigSchema } from "./schema.js";

describe("DefenceConfigSchema", () => {
  const minimalValid = {
    thesis: { path: "./thesis.pdf" },
    opponents: [{ name: "Prof. Jane Smith", role: "primary" }],
  };

  it("parses a minimal valid config (one primary opponent + thesis path)", () => {
    const result = DefenceConfigSchema.safeParse(minimalValid);
    expect(result.success).toBe(true);
  });

  it("parses config with all optional fields", () => {
    const full = {
      thesis: {
        path: "./thesis.pdf",
        format: "pdf",
        title: "My PhD Thesis",
        field: "Biomedical Science",
      },
      opponents: [
        {
          name: "Prof. Jane Smith",
          role: "primary",
          institution: "University of Oxford",
          orcid: "0000-0002-1234-5678",
          links: ["https://scholar.google.com/citations?user=abc123"],
          known_papers: ["A Study of Something Important"],
        },
      ],
      api_keys: {
        ncbi_api_key: "abc123",
        semantic_scholar_api_key: "def456",
      },
    };
    const result = DefenceConfigSchema.safeParse(full);
    expect(result.success).toBe(true);
  });

  it("returns error containing 'name' when opponent name is missing", () => {
    const invalid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [{ role: "primary" }],
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ");
      expect(messages.toLowerCase()).toContain("name");
    }
  });

  it("returns error containing 'path' when thesis path is missing", () => {
    const invalid = {
      thesis: {},
      opponents: [{ name: "Prof. Jane Smith", role: "primary" }],
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ");
      expect(messages.toLowerCase()).toContain("path");
    }
  });

  it("returns error when opponents array is missing", () => {
    const invalid = {
      thesis: { path: "./thesis.pdf" },
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("returns error containing 'primary' when no primary opponent exists", () => {
    const invalid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [{ name: "Prof. Jane Smith", role: "secondary" }],
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message).join(" ");
      expect(messages.toLowerCase()).toContain("primary");
    }
  });

  it("returns error containing 'ORCID' for invalid ORCID format '1234'", () => {
    const invalid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [{ name: "Prof. Jane Smith", role: "primary", orcid: "1234" }],
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message).join(" ");
      expect(messages.toUpperCase()).toContain("ORCID");
    }
  });

  it("passes with a valid ORCID '0000-0002-1234-5678'", () => {
    const valid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [
        { name: "Prof. Jane Smith", role: "primary", orcid: "0000-0002-1234-5678" },
      ],
    };
    const result = DefenceConfigSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("returns error containing 'URL' for invalid URL in links array", () => {
    const invalid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [
        { name: "Prof. Jane Smith", role: "primary", links: ["not-a-url"] },
      ],
    };
    const result = DefenceConfigSchema.safeParse(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message).join(" ");
      expect(messages.toUpperCase()).toContain("URL");
    }
  });

  it("passes with multiple opponents (one primary, one secondary)", () => {
    const valid = {
      thesis: { path: "./thesis.pdf" },
      opponents: [
        { name: "Prof. Jane Smith", role: "primary" },
        { name: "Dr. John Doe", role: "secondary" },
      ],
    };
    const result = DefenceConfigSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("passes with api_keys containing ncbi_api_key and semantic_scholar_api_key", () => {
    const valid = {
      ...minimalValid,
      api_keys: {
        ncbi_api_key: "my-ncbi-key",
        semantic_scholar_api_key: "my-ss-key",
      },
    };
    const result = DefenceConfigSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("passes when api_keys is omitted entirely", () => {
    const result = DefenceConfigSchema.safeParse(minimalValid);
    expect(result.success).toBe(true);
  });

  it("accepts 'pdf' and 'markdown' thesis formats and rejects 'txt'", () => {
    const withPdf = {
      ...minimalValid,
      thesis: { path: "./thesis.pdf", format: "pdf" },
    };
    const withMarkdown = {
      ...minimalValid,
      thesis: { path: "./thesis.md", format: "markdown" },
    };
    const withTxt = {
      ...minimalValid,
      thesis: { path: "./thesis.txt", format: "txt" },
    };

    expect(DefenceConfigSchema.safeParse(withPdf).success).toBe(true);
    expect(DefenceConfigSchema.safeParse(withMarkdown).success).toBe(true);
    expect(DefenceConfigSchema.safeParse(withTxt).success).toBe(false);
  });
});
