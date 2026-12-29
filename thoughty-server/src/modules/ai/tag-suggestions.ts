import { extractJsonCandidate } from '@/common/utils/json-content.util';
import type { OpenRouterUsageReporter } from './ai-usage.service';
import { requireOpenRouterCompletion } from './openrouter-chat';
import { TAG_SUGGESTIONS_INSTRUCTION } from './prompt-instructions';

interface RequestTagSuggestionsOptions {
  apiKey: string;
  model: string;
  content: string;
  existingTags: string[];
  maxTags: number;
  onUsage?: OpenRouterUsageReporter;
}

function parseTags(rawContent: string): string[] {
  const candidate = extractJsonCandidate(rawContent, '[') ?? '[]';

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return [
      ...new Set(
        parsed
          .filter((value): value is string => typeof value === 'string')
          .map((value) => value.trim().replace(/^#+/, '').toLowerCase().replaceAll(/\s+/g, '-'))
          .filter(Boolean),
      ),
    ];
  } catch {
    return [];
  }
}

export async function requestTagSuggestions({
  apiKey,
  model,
  content,
  existingTags,
  maxTags,
  onUsage,
}: RequestTagSuggestionsOptions): Promise<string[]> {
  const { rawText } = await requireOpenRouterCompletion(
    {
      apiKey,
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: TAG_SUGGESTIONS_INSTRUCTION },
        {
          role: 'user',
          content: JSON.stringify({
            maxTags,
            existingTags,
            entry: content,
          }),
        },
      ],
    },
    { onUsage },
  );

  return parseTags(rawText || '[]')
    .filter((tag) => !existingTags.some((existing) => existing.toLowerCase() === tag))
    .slice(0, maxTags);
}
