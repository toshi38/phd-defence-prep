/**
 * ORCID public API client.
 * Fetches researcher profile data (name, bio, positions, works) from
 * the ORCID public API at pub.orcid.org/v3.0/.
 * No authentication required for public data.
 */

/**
 * Parsed data from an ORCID public profile.
 */
export interface OrcidData {
  name: string;
  bio: string | null;
  currentPositions: Array<{
    institution: string;
    department: string | null;
    role: string | null;
  }>;
  works: Array<{
    title: string;
    doi: string | null;
    pmid: string | null;
    year: number | null;
    type: string | null;
  }>;
}

/**
 * Safely access a nested property, returning undefined if any level is missing.
 */
function safeGet(obj: unknown, ...keys: string[]): unknown {
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Parse the deeply nested ORCID v3.0 JSON response into a flat OrcidData structure.
 *
 * Navigates:
 * - person.name.given-names.value + person.name.family-name.value for full name
 * - person.biography.content for bio (null if absent)
 * - activities-summary.employments.affiliation-group[].summaries[].employment-summary
 *   for positions (filtered to current by checking end-date is null)
 * - activities-summary.works.group[].work-summary[] for works
 */
export function parseOrcidResponse(data: unknown): OrcidData {
  const givenNames = safeGet(data, "person", "name", "given-names", "value");
  const familyName = safeGet(data, "person", "name", "family-name", "value");
  const name = [givenNames, familyName].filter(Boolean).join(" ");

  const bioContent = safeGet(data, "person", "biography", "content");
  const bio = typeof bioContent === "string" ? bioContent : null;

  // Extract current positions (end-date is null)
  const affiliationGroups = safeGet(
    data,
    "activities-summary",
    "employments",
    "affiliation-group"
  );
  const currentPositions: OrcidData["currentPositions"] = [];

  if (Array.isArray(affiliationGroups)) {
    for (const group of affiliationGroups) {
      const summaries = (group as Record<string, unknown>).summaries;
      if (!Array.isArray(summaries)) continue;

      for (const summary of summaries) {
        const employment = safeGet(summary, "employment-summary");
        if (!employment || typeof employment !== "object") continue;

        const emp = employment as Record<string, unknown>;
        const endDate = emp["end-date"];

        // Only include positions without an end date (current)
        if (endDate != null) continue;

        const orgName = safeGet(emp, "organization", "name");
        const department = emp["department-name"];
        const role = emp["role-title"];

        currentPositions.push({
          institution: typeof orgName === "string" ? orgName : "Unknown",
          department: typeof department === "string" ? department : null,
          role: typeof role === "string" ? role : null,
        });
      }
    }
  }

  // Extract works
  const workGroups = safeGet(
    data,
    "activities-summary",
    "works",
    "group"
  );
  const works: OrcidData["works"] = [];

  if (Array.isArray(workGroups)) {
    for (const group of workGroups) {
      const workSummaries = (group as Record<string, unknown>)["work-summary"];
      if (!Array.isArray(workSummaries)) continue;

      // Take the first work-summary from each group (they represent the same work)
      const ws = workSummaries[0];
      if (!ws || typeof ws !== "object") continue;

      const wsObj = ws as Record<string, unknown>;

      const title = safeGet(wsObj, "title", "title", "value");
      const year = safeGet(wsObj, "publication-date", "year", "value");
      const type = wsObj.type;

      // Extract external identifiers
      let doi: string | null = null;
      let pmid: string | null = null;

      const externalIds = safeGet(wsObj, "external-ids", "external-id");
      if (Array.isArray(externalIds)) {
        for (const eid of externalIds) {
          const eidObj = eid as Record<string, unknown>;
          const idType = eidObj["external-id-type"];
          const idValue = eidObj["external-id-value"];

          if (idType === "doi" && typeof idValue === "string") {
            doi = idValue;
          } else if (idType === "pmid" && typeof idValue === "string") {
            pmid = idValue;
          }
        }
      }

      works.push({
        title: typeof title === "string" ? title : "Untitled",
        doi,
        pmid,
        year: typeof year === "string" ? parseInt(year, 10) : null,
        type: typeof type === "string" ? type : null,
      });
    }
  }

  return { name, bio, currentPositions, works };
}

/**
 * Fetch a public ORCID profile from the ORCID v3.0 API.
 *
 * @param orcid - The ORCID identifier (format: XXXX-XXXX-XXXX-XXXX)
 * @returns Parsed profile data, or null if the ORCID is invalid/not found
 */
export async function fetchOrcidProfile(
  orcid: string
): Promise<OrcidData | null> {
  const url = `https://pub.orcid.org/v3.0/${orcid}/record`;

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return parseOrcidResponse(data);
  } catch {
    return null;
  }
}
