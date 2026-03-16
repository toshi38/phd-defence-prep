/**
 * Generate a filesystem-safe slug from an opponent's name.
 * Lowercase, replace non-alphanumeric (except hyphens) with empty,
 * spaces to hyphens, collapse multiple hyphens, trim, truncate to 60 chars.
 */
export function opponentSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
