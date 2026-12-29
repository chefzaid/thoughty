import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { AI_ACCESS_DISABLED_SETTING } from '@/modules/config/config.service';
import { modelDefaultsWith } from './ai-model-defaults.test-helpers';
import {
  requireOpenRouterChat,
  requireOpenRouterCompletion,
  requireOpenRouterCredential,
} from './openrouter-chat';

describe('openrouter-chat helpers', () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENROUTER_API_KEY;
  const fetchMock = jest.fn();

  beforeEach(() => {
    globalThis.fetch = fetchMock as typeof fetch;
    process.env.OPENROUTER_API_KEY = 'sk-or-shared';
    fetchMock.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;
  });

  it('throws AI_KEY_NOT_CONFIGURED when no key is available', async () => {
    delete process.env.OPENROUTER_API_KEY;
    const configService = { getDecryptedConfig: jest.fn().mockResolvedValue('') };

    await expectApiError(
      requireOpenRouterCredential(configService, 1),
      BadRequestException,
      'AI_KEY_NOT_CONFIGURED',
    );
  });

  it('maps network, HTTP, JSON, and empty-text errors to AI_PROVIDER_FAILED and still records usage', async () => {
    const completion = {
      apiKey: 'sk-test',
      model: 'openai/gpt-4o-mini',
      temperature: 0.2,
      messages: [{ role: 'user' as const, content: 'hi' }],
    };

    fetchMock.mockRejectedValueOnce(new Error('offline'));
    await expectApiError(requireOpenRouterCompletion(completion), BadGatewayException, 'AI_PROVIDER_FAILED');

    fetchMock.mockResolvedValueOnce({ ok: false, json: jest.fn() });
    await expectApiError(requireOpenRouterCompletion(completion), BadGatewayException, 'AI_PROVIDER_FAILED');

    fetchMock.mockResolvedValueOnce({ ok: true, json: jest.fn().mockRejectedValue(new Error('bad json')) });
    await expectApiError(requireOpenRouterCompletion(completion), BadGatewayException, 'AI_PROVIDER_FAILED');

    const onUsage = jest.fn().mockResolvedValue(undefined);
    const emptyBody = { choices: [{ message: { content: '   ' } }], usage: { total_tokens: 5 } };
    fetchMock.mockResolvedValueOnce({ ok: true, json: jest.fn().mockResolvedValue(emptyBody) });
    await expectApiError(
      requireOpenRouterCompletion(completion, { onUsage, requireNonEmpty: 'Nothing returned' }),
      BadGatewayException,
      'AI_PROVIDER_FAILED',
    );
    expect(onUsage).toHaveBeenCalledWith(emptyBody, 'openai/gpt-4o-mini');
  });

  it('resolves credentials once and records usage in requireOpenRouterChat', async () => {
    const configService = { getDecryptedConfig: jest.fn().mockResolvedValue('') };
    const usageService = { recordResponse: jest.fn().mockResolvedValue(undefined) };
    const body = { choices: [{ message: { content: '  answer  ' } }] };
    fetchMock.mockResolvedValueOnce({ ok: true, json: jest.fn().mockResolvedValue(body) });

    const text = await requireOpenRouterChat(
      { configService, modelDefaults: modelDefaultsWith(), usageService: usageService as never },
      7,
      { task: 'chat', temperature: 0.5, system: 'sys', user: 'hello' },
      { requireNonEmpty: true },
    );

    expect(text).toBe('answer');
    expect(
      configService.getDecryptedConfig.mock.calls.filter(([, key]) => key === AI_ACCESS_DISABLED_SETTING),
    ).toHaveLength(1);
    expect(usageService.recordResponse).toHaveBeenCalledWith(
      { userId: 7, source: 'server', task: 'chat' },
      'openai/gpt-4o-mini',
      body,
    );
  });
});
