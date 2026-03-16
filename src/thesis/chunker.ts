import type { Section } from "./types.js";

/**
 * Minimum word count threshold for standalone sections.
 * Sections below this are merged into the following sibling.
 */
const SHORT_SECTION_THRESHOLD = 100;

/**
 * Count whitespace-separated words in a string.
 */
function countWords(text: string): number {
  const stripped = text.replace(/[#|*_`~\[\]\-]/g, " ");
  const words = stripped.split(/\s+/).filter((w) => w.length > 0);
  return words.length;
}

/**
 * Process sections by merging short sections into their following sibling.
 *
 * Rules:
 * 1. If a section has wordCount < 100 and a following sibling exists at the
 *    same depth under the same parent, merge it into the following sibling.
 * 2. The short section's content is prepended with a merge comment for traceability.
 * 3. Footnotes and images are moved from the short section into the merged section.
 * 4. Sections are NOT merged across different parent chapters.
 * 5. Sections with children are NOT merged (they are structural nodes).
 * 6. Sections with >2000 words of content before sub-sections are kept as-is.
 *
 * @param sections - Array of Section objects in document order
 * @returns Processed sections array with short sections merged
 */
export function chunkSections(sections: Section[]): Section[] {
  if (sections.length <= 1) return sections.map((s) => ({ ...s }));

  // Work on copies to avoid mutating input
  const working = sections.map((s) => ({
    ...s,
    children: [...s.children],
    footnotes: [...s.footnotes],
    images: [...s.images],
  }));

  const result: Section[] = [];
  let i = 0;

  while (i < working.length) {
    const current = working[i];

    // Check if this is a short section eligible for merging
    if (
      current.wordCount < SHORT_SECTION_THRESHOLD &&
      current.children.length === 0 && // Don't merge sections with children
      i + 1 < working.length
    ) {
      const next = working[i + 1];

      // Only merge with following sibling at same depth under same parent
      if (
        next.depth === current.depth &&
        next.parent === current.parent
      ) {
        // Prepend merged content with identity comment
        next.content =
          `<!-- Merged from section ${current.number} -->\n${current.content}\n\n${next.content}`;
        next.wordCount = countWords(next.content);

        // Move footnotes and images
        next.footnotes = [...current.footnotes, ...next.footnotes];
        next.images = [...current.images, ...next.images];

        i++; // Skip the short section
        continue;
      }
    }

    result.push(current);
    i++;
  }

  return result;
}
