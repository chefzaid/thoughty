import type { OpenRouterUsageReporter } from './ai-usage.service';
import { requireOpenRouterCompletion } from './openrouter-chat';
import { ENTRY_SUMMARY_INSTRUCTION } from './prompt-instructions';

export interface EntrySummaryLifeContext {
  lifeScore: number | null;
  areaScores: Array<{ area: string; score: number }>;
  logs: Array<{ log: string; count: number; titles: string[] }>;
}

interface RequestEntrySummaryOptions {
  apiKey: string;
  model: string;
  content: string;
  includeDetails?: string;
  excludeDetails?: string;
  lifeTracking?: EntrySummaryLifeContext;
  onUsage?: OpenRouterUsageReporter;
}

export async function requestEntrySummary({
  apiKey,
  model,
  content,
  includeDetails,
  excludeDetails,
  lifeTracking,
  onUsage,
}: RequestEntrySummaryOptions): Promise<string> {
  const payload: Record<string, unknown> = {
    includeDetails: includeDetails?.trim() || null,
    excludeDetails: excludeDetails?.trim() || null,
    entry: content,
  };
  if (lifeTracking) {
    payload.lifeTracking = lifeTracking;
  }

  const { text } = await requireOpenRouterCompletion(
    {
      apiKey,
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: ENTRY_SUMMARY_INSTRUCTION },
        {
          role: 'user',
          content: JSON.stringify(payload),
        },
      ],
    },
    { onUsage, requireNonEmpty: 'No summary received from OpenRouter' },
  );

  return text;
}
