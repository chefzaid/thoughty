import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { ConfigService } from '@/modules/config';
import { resolveAiModel, type AiModelServices } from './ai-model.util';
import type { AiTask } from './ai-tasks';
import type { AiUsageService, OpenRouterUsageReporter } from './ai-usage.service';
import {
  resolveOpenRouterCredential,
  type ResolvedOpenRouterCredential,
} from './openrouter-credential.util';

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

export interface OpenRouterCompletionResult {
  readonly text: string;
  readonly rawText: string;
  readonly response: unknown;
}

export interface RequireOpenRouterCompletionOptions {
  readonly onUsage?: OpenRouterUsageReporter;
  /** Throw `502 AI_PROVIDER_FAILED` when the model returns empty text (with optional detail message). */
  readonly requireNonEmpty?: boolean | string;
}

function buildOpenRouterMessages(
  request: Pick<OpenRouterChatRequest, 'system' | 'user'>,
): OpenRouterCompletion['messages'] {
  return [
    { role: 'system', content: request.system },
    ...(typeof request.user === 'string' ? [{ role: 'user' as const, content: request.user }] : request.user),
  ];
}

function fetchOpenRouterChat({ apiKey, model, temperature, messages }: OpenRouterCompletion): Promise<Response> {
  return fetch(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'Thoughty',
    },
    body: JSON.stringify({ model, temperature, messages }),
  });
}

/** Resolves the writer's OpenRouter credential, throwing `400 AI_KEY_NOT_CONFIGURED` when unavailable. */
export async function requireOpenRouterCredential(
  configService: Pick<ConfigService, 'getDecryptedConfig'>,
  userId: number,
): Promise<ResolvedOpenRouterCredential> {
  const credential = await resolveOpenRouterCredential(configService, userId);
  if (!credential) {
    throw apiError(BadRequestException, 'AI_KEY_NOT_CONFIGURED');
  }
  return credential;
}

/**
 * Sends one chat completion to OpenRouter. The answer's text and the whole response (for its usage), or null when
 * the call fails or answers nothing.
 */
export async function requestOpenRouterCompletion(
  completion: OpenRouterCompletion,
): Promise<{ text: string; response: unknown } | null> {
  try {
    const response = await fetchOpenRouterChat(completion);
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
 * Sends one chat completion to OpenRouter and throws `502 AI_PROVIDER_FAILED` on transport, HTTP, JSON, or
 * (when requested) empty-response failures. Usage is recorded whenever a valid response body is received.
 */
export async function requireOpenRouterCompletion(
  completion: OpenRouterCompletion,
  options: RequireOpenRouterCompletionOptions = {},
): Promise<OpenRouterCompletionResult> {
  let response: Response;
  try {
    response = await fetchOpenRouterChat(completion);
  } catch {
    throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED');
  }

  if (!response.ok) {
    throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED');
  }

  let data: OpenRouterResponse;
  try {
    data = (await response.json()) as OpenRouterResponse;
  } catch {
    throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED', 'OpenRouter returned an invalid response');
  }

  await options.onUsage?.(data, completion.model);
  const rawText = data.choices?.[0]?.message?.content ?? '';
  const text = rawText.trim();

  if (options.requireNonEmpty && !text) {
    throw apiError(
      BadGatewayException,
      'AI_PROVIDER_FAILED',
      typeof options.requireNonEmpty === 'string' ? options.requireNonEmpty : undefined,
    );
  }

  return { text, rawText, response: data };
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
      messages: buildOpenRouterMessages(request),
    });
    if (!answer) return null;
    await services.usageService?.recordResponse({ userId, source: credential.source, task: request.task }, model, answer.response);
    return answer.text || null;
  } catch {
    return null;
  }
}

/**
 * Asks OpenRouter once for the writer, throwing `400 AI_KEY_NOT_CONFIGURED` when no key is available and
 * `502 AI_PROVIDER_FAILED` when the provider fails (or returns empty text when `requireNonEmpty` is set).
 */
export async function requireOpenRouterChat(
  services: OpenRouterChatServices,
  userId: number,
  request: OpenRouterChatRequest,
  options: Pick<RequireOpenRouterCompletionOptions, 'requireNonEmpty'> & { readonly model?: string } = {},
): Promise<string> {
  const credential = await requireOpenRouterCredential(services.configService, userId);
  const model = options.model ?? (await resolveAiModel(services, userId, request.task));
  const answer = await requireOpenRouterCompletion(
    {
      apiKey: credential.apiKey,
      model,
      temperature: request.temperature,
      messages: buildOpenRouterMessages(request),
    },
    {
      onUsage: services.usageService
        ? (response, resolvedModel) =>
            services.usageService!.recordResponse(
              { userId, source: credential.source, task: request.task },
              resolvedModel,
              response,
            )
        : undefined,
      requireNonEmpty: options.requireNonEmpty,
    },
  );
  return answer.text;
}
