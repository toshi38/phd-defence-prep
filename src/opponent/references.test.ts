import { describe, it, expect } from "vitest";
import {
  extractDoisFromReferences,
  extractPmidsFromReferences,
  parseFuzzyReference,
  findUncitedPapers,
} from "./references.js";
import type { Publication } from "./types.js";

function makePub(overrides: Partial<Publication> = {}): Publication {
  return {
    title: "Default Title",
    authors: ["Smith, J."],
    year: 2023,
    doi: null,
    pmid: null,
    arxivId: null,
    abstract: null,
    venue: null,
    source: ["semantic_scholar"],
    citationCount: null,
    ...overrides,
  };
}

describe("extractDoisFromReferences", () => {
  it("extracts DOI from a reference string containing https://doi.org/...", () => {
    const refs = [
      "Smith, J. (2023). Title. Journal. https://doi.org/10.1234/abc",
    ];
    const result = extractDoisFromReferences(refs);
    expect(result.size).toBe(1);
    expect(result.has("10.1234/abc")).toBe(true);
    expect(result.get("10.1234/abc")).toBe(refs[0]);
  });

  it("returns empty Map for references without DOIs", () => {
    const refs = ["No DOI here. Just a regular citation."];
    const result = extractDoisFromReferences(refs);
    expect(result.size).toBe(0);
  });

  it("normalizes DOI by stripping trailing punctuation", () => {
    const refs = [
      "Reference with DOI ending in period. doi: 10.1234/abc.",
    ];
    const result = extractDoisFromReferences(refs);
    expect(result.has("10.1234/abc")).toBe(true);
  });

  it("extracts multiple DOIs from multiple references", () => {
    const refs = [
      "Ref 1. https://doi.org/10.1111/first",
      "Ref 2 without DOI",
      "Ref 3. doi:10.2222/second",
    ];
    const result = extractDoisFromReferences(refs);
    expect(result.size).toBe(2);
    expect(result.has("10.1111/first")).toBe(true);
    expect(result.has("10.2222/second")).toBe(true);
  });

  it("lowercases DOIs for consistent matching", () => {
    const refs = ["Ref. https://doi.org/10.1234/ABC"];
    const result = extractDoisFromReferences(refs);
    expect(result.has("10.1234/abc")).toBe(true);
  });
});

describe("extractPmidsFromReferences", () => {
  it("extracts PMID from a reference string", () => {
    const refs = ["Smith et al. PMID: 12345678"];
    const result = extractPmidsFromReferences(refs);
    expect(result.size).toBe(1);
    expect(result.has("12345678")).toBe(true);
    expect(result.get("12345678")).toBe(refs[0]);
  });

  it("returns empty Map for references without PMIDs", () => {
    const refs = ["No PMID in this reference."];
    const result = extractPmidsFromReferences(refs);
    expect(result.size).toBe(0);
  });
});

describe("parseFuzzyReference", () => {
  it("extracts authors, year, and title words from a standard reference", () => {
    const result = parseFuzzyReference(
      "Smith, J., & Doe, R. (2023). My Paper Title. Journal Name, 15(2), 45-60."
    );
    expect(result.authors).toContain("Smith");
    expect(result.year).toBe(2023);
    expect(result.titleWords.length).toBeGreaterThan(0);
  });

  it("returns null year when no year is present", () => {
    const result = parseFuzzyReference(
      "Smith, J. Untitled Paper Without a Year."
    );
    expect(result.year).toBeNull();
  });

  it("extracts author surnames before parenthesized year", () => {
    const result = parseFuzzyReference(
      "Zhang, W., & Li, X. (2021). Deep Neural Networks. Nature, 600, 1-10."
    );
    expect(result.authors).toContain("Zhang");
    expect(result.year).toBe(2021);
  });
});

describe("findUncitedPapers", () => {
  it("returns empty when publication DOI matches a thesis reference DOI", () => {
    const pubs = [makePub({ title: "Cited Paper", doi: "10.1234/abc" })];
    const refs = [
      "Smith, J. (2023). Cited Paper. Journal. https://doi.org/10.1234/abc",
    ];
    const result = findUncitedPapers(pubs, refs);
    expect(result).toHaveLength(0);
  });

  it("returns publication whose DOI does not match and title does not fuzzy-match any reference", () => {
    const pubs = [
      makePub({
        title: "Completely Novel Paper About Quantum Gravity",
        doi: "10.9999/zzz",
        authors: ["Unique, A."],
      }),
    ];
    const refs = [
      "Smith, J. (2023). Unrelated Reference. Journal. https://doi.org/10.1234/abc",
    ];
    const result = findUncitedPapers(pubs, refs);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe(
      "Completely Novel Paper About Quantum Gravity"
    );
  });

  it("returns empty when publication has no DOI but title fuzzy-matches a reference (>= 0.85) with matching first author and year", () => {
    const pubs = [
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W."],
        year: 2022,
        doi: null,
      }),
    ];
    const refs = [
      "Zhang, W., & Li, X. (2022). Advanced Machine Learning Methods for Natural Language Processing. Nature, 600, 1-10.",
    ];
    const result = findUncitedPapers(pubs, refs);
    expect(result).toHaveLength(0);
  });

  it("returns empty when publication PMID matches a thesis reference PMID", () => {
    const pubs = [
      makePub({ title: "Some Paper", pmid: "12345678", doi: null }),
    ];
    const refs = ["Author et al. (2023). Some Paper. Journal. PMID: 12345678"];
    const result = findUncitedPapers(pubs, refs);
    expect(result).toHaveLength(0);
  });

  it("correctly identifies multiple uncited papers from a mixed list", () => {
    const pubs = [
      makePub({ title: "Cited Via DOI", doi: "10.1234/cited" }),
      makePub({
        title: "Uncited Paper One",
        doi: "10.1234/uncited1",
        authors: ["Author1, A."],
      }),
      makePub({
        title: "Uncited Paper Two",
        doi: null,
        authors: ["Author2, B."],
        year: 2021,
      }),
    ];
    const refs = [
      "Ref. https://doi.org/10.1234/cited",
    ];
    const result = findUncitedPapers(pubs, refs);
    expect(result).toHaveLength(2);
  });
});
