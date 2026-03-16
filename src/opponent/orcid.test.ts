import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parseOrcidResponse, fetchOrcidProfile } from "./orcid.js";
import { opponentSlug } from "./slug.js";

describe("opponentSlug", () => {
  it("converts name with title to slug", () => {
    expect(opponentSlug("Prof. Jane Smith")).toBe("prof-jane-smith");
  });

  it("preserves hyphens in names", () => {
    expect(opponentSlug("Dr. Maria Garcia-Lopez")).toBe(
      "dr-maria-garcia-lopez"
    );
  });

  it("collapses extra spaces", () => {
    expect(opponentSlug("Name With  Extra   Spaces")).toBe(
      "name-with-extra-spaces"
    );
  });
});

describe("parseOrcidResponse", () => {
  it("extracts name from person.name fields", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: { group: [] },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.name).toBe("Jane Smith");
  });

  it("extracts bio from person.biography.content", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
        biography: { content: "A researcher in machine learning." },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: { group: [] },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.bio).toBe("A researcher in machine learning.");
  });

  it("returns null bio when biography field is absent", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: { group: [] },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.bio).toBeNull();
  });

  it("extracts current positions from employment summaries", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: {
          "affiliation-group": [
            {
              summaries: [
                {
                  "employment-summary": {
                    organization: { name: "MIT" },
                    "department-name": "CS",
                    "role-title": "Professor",
                    "end-date": null,
                  },
                },
              ],
            },
          ],
        },
        works: { group: [] },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.currentPositions).toEqual([
      { institution: "MIT", department: "CS", role: "Professor" },
    ]);
  });

  it("extracts works with DOIs from work summaries", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: {
          group: [
            {
              "work-summary": [
                {
                  title: { title: { value: "My Paper" } },
                  "external-ids": {
                    "external-id": [
                      {
                        "external-id-type": "doi",
                        "external-id-value": "10.1234/abc",
                      },
                    ],
                  },
                  "publication-date": { year: { value: "2023" } },
                  type: "journal-article",
                },
              ],
            },
          ],
        },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.works).toHaveLength(1);
    expect(result.works[0]).toEqual({
      title: "My Paper",
      doi: "10.1234/abc",
      pmid: null,
      year: 2023,
      type: "journal-article",
    });
  });

  it("handles works without DOIs gracefully", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: {
          group: [
            {
              "work-summary": [
                {
                  title: { title: { value: "A Paper Without DOI" } },
                  "external-ids": {
                    "external-id": [],
                  },
                  "publication-date": { year: { value: "2020" } },
                  type: "conference-paper",
                },
              ],
            },
          ],
        },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.works).toHaveLength(1);
    expect(result.works[0].doi).toBeNull();
    expect(result.works[0].pmid).toBeNull();
    expect(result.works[0].title).toBe("A Paper Without DOI");
  });

  it("extracts PMID from external ids", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: { "affiliation-group": [] },
        works: {
          group: [
            {
              "work-summary": [
                {
                  title: { title: { value: "PubMed Paper" } },
                  "external-ids": {
                    "external-id": [
                      {
                        "external-id-type": "pmid",
                        "external-id-value": "12345678",
                      },
                    ],
                  },
                  "publication-date": { year: { value: "2021" } },
                  type: "journal-article",
                },
              ],
            },
          ],
        },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.works[0].pmid).toBe("12345678");
    expect(result.works[0].doi).toBeNull();
  });

  it("filters out ended positions (non-null end-date)", () => {
    const data = {
      person: {
        name: {
          "given-names": { value: "Jane" },
          "family-name": { value: "Smith" },
        },
      },
      "activities-summary": {
        employments: {
          "affiliation-group": [
            {
              summaries: [
                {
                  "employment-summary": {
                    organization: { name: "Harvard" },
                    "department-name": "Physics",
                    "role-title": "Postdoc",
                    "end-date": { year: { value: "2020" } },
                  },
                },
              ],
            },
            {
              summaries: [
                {
                  "employment-summary": {
                    organization: { name: "MIT" },
                    "department-name": "CS",
                    "role-title": "Professor",
                    "end-date": null,
                  },
                },
              ],
            },
          ],
        },
        works: { group: [] },
      },
    };

    const result = parseOrcidResponse(data);
    expect(result.currentPositions).toHaveLength(1);
    expect(result.currentPositions[0].institution).toBe("MIT");
  });
});

describe("fetchOrcidProfile", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns parsed data for a successful 200 response", async () => {
    const mockResponse = {
      ok: true,
      json: async () => ({
        person: {
          name: {
            "given-names": { value: "Jane" },
            "family-name": { value: "Smith" },
          },
        },
        "activities-summary": {
          employments: { "affiliation-group": [] },
          works: { group: [] },
        },
      }),
    };
    vi.mocked(globalThis.fetch).mockResolvedValue(
      mockResponse as unknown as Response
    );

    const result = await fetchOrcidProfile("0000-0002-1825-0097");
    expect(result).not.toBeNull();
    expect(result!.name).toBe("Jane Smith");
    expect(vi.mocked(globalThis.fetch)).toHaveBeenCalledWith(
      "https://pub.orcid.org/v3.0/0000-0002-1825-0097/record",
      { headers: { Accept: "application/json" } }
    );
  });

  it("returns null for a 404 response", async () => {
    const mockResponse = { ok: false, status: 404 };
    vi.mocked(globalThis.fetch).mockResolvedValue(
      mockResponse as unknown as Response
    );

    const result = await fetchOrcidProfile("0000-0000-0000-0000");
    expect(result).toBeNull();
  });

  it("returns null on fetch error (network failure)", async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error("Network error"));

    const result = await fetchOrcidProfile("0000-0002-1825-0097");
    expect(result).toBeNull();
  });
});
