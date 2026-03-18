/**
 * Template-based prompt generator for dynamic specialist agents.
 * Reads a base template and replaces placeholders with topic-specific content.
 */

import { readFileSync } from "fs";
import { join } from "path";
import type { DynamicTopic, GeneratedPromptMetadata } from "./types.js";

/**
 * Generate a specialist agent prompt from a base template.
 *
 * Reads the template file for the topic's baseTemplate, replaces all
 * placeholders with topic-specific values, and returns the filled prompt
 * along with metadata for tracking.
 */
export function generatePrompt(
  topic: DynamicTopic,
  thesisTitle: string,
  opponentName: string,
  templateDir: string
): { prompt: string; metadata: GeneratedPromptMetadata } {
  const templatePath = join(templateDir, `${topic.baseTemplate}.md`);
  let prompt = readFileSync(templatePath, "utf-8");

  const slug = topic.id.replace("topic-", "");

  prompt = prompt
    .replace(/\{AGENT_NAME\}/g, `${topic.name} Specialist`)
    .replace(/\{AGENT_SLUG\}/g, slug)
    .replace(/\{TOPIC_NAME\}/g, topic.name)
    .replace(/\{TOPIC_DESCRIPTION\}/g, topic.description)
    .replace(/\{RELEVANT_SECTIONS\}/g, topic.relevantSectionIds.join(", "))
    .replace(/\{OPPONENT_RELEVANCE\}/g, topic.opponentRelevance)
    .replace(/\{THESIS_TITLE\}/g, thesisTitle)
    .replace(/\{OPPONENT_NAME\}/g, opponentName)
    .replace(/\{TOPIC_KEYWORDS\}/g, topic.keywords.join(", "))
    .replace(/\{TOPIC_ID\}/g, topic.id);

  const metadata: GeneratedPromptMetadata = {
    topicId: topic.id,
    topicName: topic.name,
    baseTemplate: topic.baseTemplate,
    generatedAt: new Date().toISOString(),
    promptPath: `generated-agents/${slug}.md`,
    relevantSectionIds: topic.relevantSectionIds,
  };

  return { prompt, metadata };
}
