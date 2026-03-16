/**
 * Profile output writer for opponent research.
 * Produces dual output: markdown for human review and JSON for downstream agents.
 * Follows the thesis writer's dual-output pattern from Phase 2.
 */

import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import type {
  OpponentProfile,
  Publication,
  RelevantPaper,
  UncitedPaper,
} from "./types.js";
import { DEFENCE_DIR } from "../config/defaults.js";

/**
 * Format a DOI as a clickable link.
 */
function doiLink(doi: string): string {
  return `[doi:${doi}](https://doi.org/${doi})`;
}

/**
 * Format a PMID as a clickable link.
 */
function pmidLink(pmid: string): string {
  return `[PMID:${pmid}](https://pubmed.ncbi.nlm.nih.gov/${pmid})`;
}

/**
 * Format identifier links for a publication.
 */
function identifierLinks(pub: Publication): string {
  const links: string[] = [];
  if (pub.doi) links.push(doiLink(pub.doi));
  if (pub.pmid) links.push(pmidLink(pub.pmid));
  if (pub.arxivId) links.push(`[arXiv:${pub.arxivId}](https://arxiv.org/abs/${pub.arxivId})`);
  return links.join(" | ");
}

/**
 * Format a year for display, handling null.
 */
function displayYear(year: number | null): string {
  return year != null ? String(year) : "n.d.";
}

/**
 * Generate a comprehensive markdown document from an opponent profile.
 *
 * Sections (in order):
 * 1. Title with metadata
 * 2. Biography
 * 3. Research Themes
 * 4. Methodological Preferences
 * 5. Thesis-Relevant Publications
 * 6. Uncited Relevant Papers
 * 7. Full Publication List
 * 8. Data Sources
 */
export function formatProfileMarkdown(profile: OpponentProfile): string {
  const lines: string[] = [];

  // Title and metadata
  lines.push(`# Opponent Profile: ${profile.name}`);
  lines.push("");
  lines.push(`*Researched: ${profile.researchedAt}*`);
  lines.push(`*Sources: ${profile.sourcesUsed.join(", ")}*`);
  if (profile.sourceWarnings.length > 0) {
    lines.push("");
    lines.push(`**Warnings:** ${profile.sourceWarnings.join("; ")}`);
  }
  lines.push("");

  // Biography
  lines.push("## Biography");
  lines.push("");
  lines.push(profile.bio ?? "No biography available.");
  lines.push("");
  lines.push("**Current Positions:**");
  if (profile.currentPositions.length > 0) {
    for (const pos of profile.currentPositions) {
      lines.push(`- ${pos}`);
    }
  } else {
    lines.push("- None listed");
  }
  lines.push("");
  lines.push(`**Institution:** ${profile.institution ?? "Not specified"}`);
  lines.push(`**ORCID:** ${profile.orcid ?? "Not provided"}`);
  lines.push("");

  // Research Themes
  lines.push("## Research Themes");
  lines.push("");
  if (profile.researchThemes.length > 0) {
    for (const theme of profile.researchThemes) {
      lines.push(`### ${theme.name}`);
      lines.push("");
      lines.push(theme.description);
      if (theme.representativePapers.length > 0) {
        lines.push("");
        lines.push(
          `Representative papers: ${theme.representativePapers.map(doiLink).join(", ")}`
        );
      }
      lines.push("");
    }
  } else {
    lines.push("No research themes identified yet.");
    lines.push("");
  }

  // Methodological Preferences
  lines.push("## Methodological Preferences");
  lines.push("");
  if (profile.methodologicalPreferences.length > 0) {
    for (const pref of profile.methodologicalPreferences) {
      lines.push(`- ${pref}`);
    }
  } else {
    lines.push("No methodological preferences identified yet.");
  }
  lines.push("");

  // Thesis-Relevant Publications
  lines.push("## Thesis-Relevant Publications");
  lines.push("");
  if (profile.thesisRelevantPapers.length > 0) {
    for (const rp of profile.thesisRelevantPapers) {
      formatRelevantPaper(lines, rp);
    }
  } else {
    lines.push("No thesis-relevant publications identified yet.");
    lines.push("");
  }

  // Uncited Relevant Papers
  lines.push("## Uncited Relevant Papers");
  lines.push("");
  if (profile.uncitedRelevantPapers.length > 0) {
    lines.push(
      "> These opponent publications appear relevant to your thesis but are not cited."
    );
    lines.push("");
    for (const up of profile.uncitedRelevantPapers) {
      formatUncitedPaper(lines, up);
    }
  } else {
    lines.push("No uncited relevant papers found.");
    lines.push("");
  }

  // Full Publication List
  lines.push("## Full Publication List");
  lines.push("");
  lines.push(
    `${profile.publications.length} publications found (cap: ${profile.publicationCap})`
  );
  lines.push("");
  for (let i = 0; i < profile.publications.length; i++) {
    formatPublicationListItem(lines, profile.publications[i], i + 1);
  }

  // Data Sources
  lines.push("## Data Sources");
  lines.push("");
  lines.push(`**Used:** ${profile.sourcesUsed.join(", ")}`);
  lines.push(
    `**Failed:** ${profile.sourcesFailed.length > 0 ? profile.sourcesFailed.join(", ") : "None"}`
  );
  if (profile.sourceWarnings.length > 0) {
    lines.push("**Warnings:**");
    for (const warning of profile.sourceWarnings) {
      lines.push(`- ${warning}`);
    }
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * Format a thesis-relevant paper section.
 */
function formatRelevantPaper(lines: string[], rp: RelevantPaper): void {
  const pub = rp.publication;
  lines.push(`### ${pub.title} (${displayYear(pub.year)})`);
  lines.push("");
  lines.push(`**Relevant to:** ${rp.relevantToSections.join(", ")}`);
  lines.push(`**Why:** ${rp.relevanceReason}`);
  const links = identifierLinks(pub);
  if (links) {
    lines.push(links);
  }
  lines.push("");
}

/**
 * Format an uncited relevant paper section.
 */
function formatUncitedPaper(lines: string[], up: UncitedPaper): void {
  const pub = up.publication;
  lines.push(
    `### ${pub.title} (${displayYear(pub.year)}) [${up.suggestedImportance} importance]`
  );
  lines.push("");
  lines.push(`**Relevant to:** ${up.relevantToSections.join(", ")}`);
  lines.push(`**Why it matters:** ${up.whyItMatters}`);
  const links = identifierLinks(pub);
  if (links) {
    lines.push(links);
  }
  lines.push("");
}

/**
 * Format a numbered publication in the full list.
 */
function formatPublicationListItem(
  lines: string[],
  pub: Publication,
  num: number
): void {
  lines.push(
    `${num}. **${pub.title}** (${displayYear(pub.year)})${pub.venue ? ` -- ${pub.venue}` : ""}`
  );
  if (pub.authors.length > 0) {
    lines.push(`   Authors: ${pub.authors.join(", ")}`);
  }
  const links = identifierLinks(pub);
  if (links) {
    lines.push(`   ${links}`);
  }
  lines.push("");
}

/**
 * Write opponent profile files to disk.
 *
 * Creates:
 * - {basePath}/.defence/opponent/{slug}/opponent-profile.md (human-readable)
 * - {basePath}/.defence/opponent/{slug}/opponent-profile.json (machine-readable)
 *
 * @param profile - The complete opponent profile
 * @param basePath - Project root directory (where .defence/ lives)
 * @returns Success with file paths, or failure with error message
 */
export function writeOpponentProfile(
  profile: OpponentProfile,
  basePath: string
):
  | { success: true; paths: { markdown: string; json: string; directory: string } }
  | { success: false; error: string } {
  try {
    const directory = join(basePath, DEFENCE_DIR, "opponent", profile.slug);
    const markdownPath = join(directory, "opponent-profile.md");
    const jsonPath = join(directory, "opponent-profile.json");

    // Create directory
    mkdirSync(directory, { recursive: true });

    // Write markdown
    const markdown = formatProfileMarkdown(profile);
    writeFileSync(markdownPath, markdown, "utf-8");

    // Write JSON (canonical data for downstream agents)
    writeFileSync(jsonPath, JSON.stringify(profile, null, 2), "utf-8");

    return {
      success: true,
      paths: {
        markdown: markdownPath,
        json: jsonPath,
        directory,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}
