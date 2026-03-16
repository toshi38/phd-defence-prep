import type { Root, Heading, RootContent } from "mdast";

/**
 * Internal representation of a raw section extracted from the AST.
 */
export interface RawSection {
  heading: string; // Heading text
  depth: number; // Heading depth (1-6), 0 for preamble
  children: RootContent[]; // AST nodes belonging to this section
}

/**
 * Extract the text content from a heading node.
 * Concatenates all text children, handling nested inline elements.
 */
export function extractHeadingText(node: Heading): string {
  return node.children
    .map((child) => {
      if ("value" in child) return child.value;
      if ("children" in child) {
        // Handle nested inlines (emphasis, strong, etc.)
        return (child.children as Array<{ value?: string }>)
          .map((c) => c.value ?? "")
          .join("");
      }
      return "";
    })
    .join("");
}

/**
 * Split a markdown AST into sections at heading boundaries.
 *
 * Each section contains a heading and all sibling nodes that follow it
 * until the next heading of the same or higher level. Content before
 * the first heading is collected into a "preamble" section with depth 0.
 */
export function splitMarkdownSections(tree: Root): RawSection[] {
  const sections: RawSection[] = [];
  let currentChildren: RootContent[] = [];
  let currentHeading = "";
  let currentDepth = 0;
  let hasStarted = false;

  for (const child of tree.children) {
    if (child.type === "heading") {
      // Flush the current section
      if (hasStarted || currentChildren.length > 0) {
        sections.push({
          heading: currentHeading,
          depth: currentDepth,
          children: currentChildren,
        });
      }

      const headingNode = child as Heading;
      currentHeading = extractHeadingText(headingNode);
      currentDepth = headingNode.depth;
      currentChildren = [child];
      hasStarted = true;
    } else {
      currentChildren.push(child);
    }
  }

  // Flush the last section
  if (hasStarted || currentChildren.length > 0) {
    sections.push({
      heading: currentHeading,
      depth: currentDepth,
      children: currentChildren,
    });
  }

  return sections;
}
