import { resolveAiModel } from './ai-model.util';
import { modelDefaultsWith } from './ai-model-defaults.test-helpers';

describe('resolveAiModel', () => {
  const env = { ...process.env };
  const settings = (values: Record<string, string>) => ({
    getDecryptedConfig: jest.fn(async (_userId: number, key: string) => values[key] ?? ''),
  });

  beforeEach(() => {
    process.env.OPENROUTER_TAG_MODEL = 'openai/server';
  });

  afterEach(() => {
    process.env = { ...env };
  });

  it('prefers the writer’s model for the task, then their overall model, then the deployment’s', async () => {
    const modelDefaults = modelDefaultsWith({ chat: 'admin/chat' });

    await expect(
      resolveAiModel({ configService: settings({ openRouterChatModel: 'anthropic/task', openRouterModel: 'openai/user' }), modelDefaults }, 3, 'chat'),
    ).resolves.toBe('anthropic/task');
    await expect(resolveAiModel({ configService: settings({ openRouterModel: 'openai/user' }), modelDefaults }, 3, 'chat')).resolves.toBe(
      'openai/user',
    );
    await expect(resolveAiModel({ configService: settings({}), modelDefaults }, 3, 'chat')).resolves.toBe('admin/chat');
    await expect(resolveAiModel({ configService: settings({}), modelDefaults }, 3, 'summary')).resolves.toBe('openai/server');
  });

  it('never reads a writer’s setting for the tasks they cannot choose for', async () => {
    const configService = settings({ openRouterModel: 'openai/user' });

    await expect(resolveAiModel({ configService, modelDefaults: modelDefaultsWith({ embedding: 'admin/embed' }) }, 3, 'embedding')).resolves.toBe(
      'admin/embed',
    );
    expect(configService.getDecryptedConfig).not.toHaveBeenCalled();
  });
});
