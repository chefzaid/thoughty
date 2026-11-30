import { resolveAiModel, type AiModelServices } from './ai-model.util';
import type { AiTask } from './ai-tasks';
import type { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface OpenRouterResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

export interface OpenRouterChatRequest {
  /** The task, whose model the call runs with (the writer's, else the deployment's). */
  readonly task: AiTask;
  readonly temperature: number;
  readonly system: string;
  /** The writer's request, or a whole conversation to answer the last message of. */
  readonly user: string | readonly OpenRouterChatMessage[];
}

export interface OpenRouterChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface OpenRouterChatServices extends AiModelServices {
  readonly usageService?: AiUsageService;
}

/** One call to OpenRouter's chat completions with a given key and model. */
export interface OpenRouterCompletion {
  readonly apiKey: string;
  readonly model: string;
  readonly temperature: number;
  readonly messages: readonly { readonly role: 'system' | 'user' | 'assistant'; readonly content: string }[];
}

/**
 * Sends one chat completion to OpenRouter. The answer's text and the whole response (for its usage), or null when
 * the call fails or answers nothing.
 */
export async function requestOpenRouterCompletion(
  { apiKey, model, temperature, messages }: OpenRouterCompletion,
): Promise<{ text: string; response: unknown } | null> {
  try {
    const response = await fetch(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Thoughty',
      },
      body: JSON.stringify({ model, temperature, messages }),
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as OpenRouterResponse;
    return { text: data.choices?.[0]?.message?.content?.trim() ?? '', response: data };
  } catch {
    return null;
  }
}

/**
 * Asks OpenRouter once for the writer, with their own key or the shared one, and records the usage.
 * The answer's text, or null when AI is not available to the writer, the call fails or the answer is empty;
 * `403 AI_ACCESS_DISABLED` when an admin turned AI off for them.
 */
export async function completeOpenRouterChat(
  services: OpenRouterChatServices,
  userId: number,
  request: OpenRouterChatRequest,
): Promise<string | null> {
  const credential = await resolveOpenRouterCredential(services.configService, userId);
  if (!credential) return null;
  try {
    const model = await resolveAiModel(services, userId, request.task);
    const answer = await requestOpenRouterCompletion({
      apiKey: credential.apiKey,
      model,
      temperature: request.temperature,
      messages: [
        { role: 'system', content: request.system },
        ...(typeof request.user === 'string' ? [{ role: 'user' as const, content: request.user }] : request.user),
      ],
    });
    if (!answer) return null;
    await services.usageService?.recordResponse({ userId, source: credential.source, task: request.task }, model, answer.response);
    return answer.text || null;
  } catch {
    return null;
  }
}
