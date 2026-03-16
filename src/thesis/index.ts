// Public API for thesis parsing module
export { parseThesis, detectFormat } from "./parser.js";
export type {
  ParseResult,
  ThesisStructure,
  Section,
  SectionImage,
  Footnote,
  ThesisMetadata,
  SupportedFormat,
} from "./types.js";
