import { describe, it, expect } from "vitest";
import {
  deduplicatePublications,
  normalizeTitle,
  titleSimilarity,
  TITLE_SIMILARITY_THRESHOLD,
} from "./dedup.js";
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

describe("normalizeTitle", () => {
  it("lowercases, strips non-word non-space chars, collapses whitespace, and trims", () => {
    expect(normalizeTitle("A Study of X: Results!")).toBe(
      "a study of x results"
    );
  });

  it("handles empty strings", () => {
    expect(normalizeTitle("")).toBe("");
  });

  it("collapses multiple spaces", () => {
    expect(normalizeTitle("Hello    World")).toBe("hello world");
  });
});

describe("titleSimilarity", () => {
  it("returns 1.0 for identical titles", () => {
    expect(titleSimilarity("Machine Learning for NLP", "Machine Learning for NLP")).toBe(1.0);
  });

  it("returns value between 0.5 and 0.9 for partially overlapping titles", () => {
    const sim = titleSimilarity("Machine Learning for NLP", "Deep Learning for NLP");
    expect(sim).toBeGreaterThanOrEqual(0.5);
    expect(sim).toBeLessThanOrEqual(0.9);
  });

  it("returns value < 0.5 for completely different titles", () => {
    const sim = titleSimilarity("Completely Different Title", "Unrelated Paper Name");
    expect(sim).toBeLessThan(0.5);
  });
});

describe("TITLE_SIMILARITY_THRESHOLD", () => {
  it("equals 0.85", () => {
    expect(TITLE_SIMILARITY_THRESHOLD).toBe(0.85);
  });
});

describe("deduplicatePublications", () => {
  it("merges two pubs with same DOI, combining source arrays and mergeLog with DOI match reason", () => {
    const pubs: Publication[] = [
      makePub({
        title: "Paper A",
        doi: "10.1234/abc",
        source: ["semantic_scholar"],
        abstract: "An abstract",
      }),
      makePub({
        title: "Paper A",
        doi: "10.1234/abc",
        source: ["openalex"],
        venue: "Nature",
      }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
    expect(result.unique[0].source).toContain("semantic_scholar");
    expect(result.unique[0].source).toContain("openalex");
    expect(result.mergeLog).toHaveLength(1);
    expect(result.mergeLog[0].reason).toContain("DOI match");
  });

  it("merges DOI-matched pubs retaining all non-null fields from both", () => {
    const pubs: Publication[] = [
      makePub({
        title: "Paper A",
        doi: "10.1234/abc",
        abstract: "An abstract from source 1",
        venue: null,
      }),
      makePub({
        title: "Paper A",
        doi: "10.1234/abc",
        abstract: null,
        venue: "Nature",
      }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(1);
    expect(result.unique[0].abstract).toBe("An abstract from source 1");
    expect(result.unique[0].venue).toBe("Nature");
  });

  it("merges two pubs with different DOIs but similar titles (>= 0.85 Jaccard), same first author, same year", () => {
    const pubs: Publication[] = [
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W.", "Li, X."],
        year: 2022,
        doi: null,
        source: ["semantic_scholar"],
      }),
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W.", "Chen, Y."],
        year: 2022,
        doi: null,
        source: ["openalex"],
      }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
    expect(result.mergeLog[0].reason).toContain("title similarity");
  });

  it("does NOT merge pubs with similar titles but different years", () => {
    const pubs: Publication[] = [
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W."],
        year: 2022,
        doi: null,
      }),
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W."],
        year: 2020,
        doi: null,
      }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(2);
    expect(result.duplicatesRemoved).toBe(0);
  });

  it("does NOT merge pubs with similar titles but different first authors", () => {
    const pubs: Publication[] = [
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Zhang, W."],
        year: 2022,
        doi: null,
      }),
      makePub({
        title: "Advanced Machine Learning Methods for Natural Language Processing",
        authors: ["Li, X."],
        year: 2022,
        doi: null,
      }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(2);
    expect(result.duplicatesRemoved).toBe(0);
  });

  it("returns both pubs unchanged when completely different", () => {
    const pubs: Publication[] = [
      makePub({ title: "Quantum Computing Survey", doi: "10.1111/aaa" }),
      makePub({ title: "Marine Biology Methods", doi: "10.2222/bbb" }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(2);
    expect(result.duplicatesRemoved).toBe(0);
    expect(result.mergeLog).toHaveLength(0);
  });

  it("handles empty input", () => {
    const result = deduplicatePublications([]);
    expect(result.unique).toHaveLength(0);
    expect(result.duplicatesRemoved).toBe(0);
    expect(result.mergeLog).toHaveLength(0);
  });

  it("handles single publication", () => {
    const result = deduplicatePublications([makePub()]);
    expect(result.unique).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(0);
  });

  it("normalizes DOI casing and trailing punctuation for matching", () => {
    const pubs: Publication[] = [
      makePub({ title: "Paper", doi: "10.1234/ABC." }),
      makePub({ title: "Paper", doi: "10.1234/abc" }),
    ];
    const result = deduplicatePublications(pubs);
    expect(result.unique).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
  });
});
