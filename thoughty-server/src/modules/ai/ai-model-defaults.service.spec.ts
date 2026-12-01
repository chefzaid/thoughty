import { AppSettingsCacheService } from '@/common/app-settings/app-settings-cache.service';
import { AiModelDefaultsService, aiModelSettingKey, readModelOverrides } from './ai-model-defaults.service';

describe('AiModelDefaultsService', () => {
  const env = { ...process.env };

  beforeEach(() => {
    process.env.OPENROUTER_TAG_MODEL = 'env/tag';
    delete process.env.OPENROUTER_EMBEDDING_MODEL;
  });

  afterEach(() => {
    process.env = { ...env };
  });

  it('keeps one override per known task and leaves out other keys and blank values', () => {
    expect(
      readModelOverrides(
        new Map([
          ['ai.model.chat', ' admin/chat '],
          ['ai.model.unknown', 'x/y'],
          ['ai.model.tone', '  '],
          ['other.chat', 'x/y'],
        ]),
      ),
    ).toEqual(new Map([['chat', 'admin/chat']]));
    expect(aiModelSettingKey('embedding')).toBe('ai.model.embedding');
  });

  it('uses an override, else the environment, else the built-in model, from the app settings cache', async () => {
    const find = jest.fn().mockResolvedValue([
      { key: 'ai.model.chat', value: 'admin/chat' },
      { key: 'limit.pushDevices', value: '4' },
    ]);
    const cache = new AppSettingsCacheService({ find });
    const service = new AiModelDefaultsService(cache);

    await expect(service.modelFor('chat')).resolves.toBe('admin/chat');
    await expect(service.modelFor('tag')).resolves.toBe('env/tag');
    await expect(service.modelFor('embedding')).resolves.toBe('openai/text-embedding-3-small');
    expect(find).toHaveBeenCalledTimes(1);

    // This process's change is read at once
    find.mockResolvedValue([]);
    service.invalidate();
    await expect(service.modelFor('chat')).resolves.toBe('env/tag');
    expect(find).toHaveBeenCalledTimes(2);
  });
});
