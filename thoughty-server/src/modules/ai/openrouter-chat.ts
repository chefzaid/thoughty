import type { ConfigService } from '@/modules/config';
import { resolveAiModel } from './ai-model.util';
import type { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface OpenRouterResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

export interface OpenRouterChatRequest {
  /** The model when the writer chose none, for this task or overall. */
  readonly defaultModel: string;
  /** The setting holding the writer's model for this task. */
  readonly modelSetting: string;
  readonly temperature: number;
  readonly system: string;
  /** The writer's request, or a whole conversation to answer the last message of. */
  readonly user: string | readonly OpenRouterChatMessage[];
}

export interface OpenRouterChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface OpenRouterChatServices {
  readonly configService: ConfigService;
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
 * The answer's text, or null when AI is not available to the writer, the call fails or the answer is empty.
 */
export async function completeOpenRouterChat(
  { configService, usageService }: OpenRouterChatServices,
  userId: number,
  request: OpenRouterChatRequest,
): Promise<string | null> {
  try {
    const credential = await resolveOpenRouterCredential(configService, userId);
    if (!credential) return null;
    const model = await resolveAiModel(configService, userId, request.defaultModel, request.modelSetting);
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
    await usageService?.recordResponse(userId, credential.source, model, answer.response);
    return answer.text || null;
  } catch {
    return null;
  }
}
