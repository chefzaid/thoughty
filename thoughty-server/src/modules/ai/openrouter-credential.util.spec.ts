import { ForbiddenException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { resolveOpenRouterCredential } from './openrouter-credential.util';

describe('resolveOpenRouterCredential', () => {
  const originalServerKey = process.env.OPENROUTER_API_KEY;
  const settings = (values: Record<string, string>) => ({
    getDecryptedConfig: jest.fn(async (_userId: number, key: string) => values[key] ?? ''),
  });

  afterEach(() => {
    if (originalServerKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalServerKey;
  });

  it('prefers a personal OpenRouter key', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server-key';
    const config = settings({ openRouterApiKey: 'sk-or-v1-personal-key' });

    await expect(resolveOpenRouterCredential(config, 4)).resolves.toEqual({
      apiKey: 'sk-or-v1-personal-key',
      source: 'personal',
    });
  });

  it('falls back to the server key and rejects unrelated setting values', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server-key';
    const config = settings({ openRouterApiKey: 'openai/model' });

    await expect(resolveOpenRouterCredential(config, 4)).resolves.toEqual({
      apiKey: 'sk-or-v1-server-key',
      source: 'server',
    });
  });

  it('returns null when no credential exists', async () => {
    delete process.env.OPENROUTER_API_KEY;

    await expect(resolveOpenRouterCredential(settings({}), 4)).resolves.toBeNull();
  });

  it('refuses a writer an admin turned AI off for, whichever key they would use', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-server-key';
    const config = settings({ aiAccessDisabledAt: '2026-11-30T09:00:00.000Z', openRouterApiKey: 'sk-or-v1-personal-key' });

    await expectApiError(resolveOpenRouterCredential(config, 4), ForbiddenException, 'AI_ACCESS_DISABLED');
    expect(config.getDecryptedConfig).toHaveBeenCalledWith(4, 'aiAccessDisabledAt');
    expect(config.getDecryptedConfig).not.toHaveBeenCalledWith(4, 'openRouterApiKey');
  });
});
