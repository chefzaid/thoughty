import type { OpenRouterUsageReporter } from './ai-usage.service';
import { requireOpenRouterCompletion } from './openrouter-chat';
import { ENTRY_SUMMARY_INSTRUCTION } from './prompt-instructions';

interface RequestEntrySummaryOptions {
  apiKey: string;
  model: string;
  content: string;
  includeDetails?: string;
  excludeDetails?: string;
  onUsage?: OpenRouterUsageReporter;
}

export async function requestEntrySummary({
  apiKey,
  model,
  content,
  includeDetails,
  excludeDetails,
  onUsage,
}: RequestEntrySummaryOptions): Promise<string> {
  const { text } = await requireOpenRouterCompletion(
    {
      apiKey,
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: ENTRY_SUMMARY_INSTRUCTION },
        {
          role: 'user',
          content: JSON.stringify({
            includeDetails: includeDetails?.trim() || null,
            excludeDetails: excludeDetails?.trim() || null,
            entry: content,
          }),
        },
      ],
    },
    { onUsage, requireNonEmpty: 'No summary received from OpenRouter' },
  );

  return text;
}
