import {
  AI_MODEL_CACHE_RETRY_MS,
  AI_MODEL_CACHE_TTL_MS,
  AiModelDefaultsService,
  aiModelSettingKey,
  readModelOverrides,
} from './ai-model-defaults.service';

describe('AiModelDefaultsService', () => {
  const env = { ...process.env };
  let now = Date.parse('2026-11-30T09:00:00Z');

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    process.env.OPENROUTER_TAG_MODEL = 'env/tag';
    delete process.env.OPENROUTER_EMBEDDING_MODEL;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = { ...env };
  });

  it('keeps one override per known task and leaves out other keys and blank values', () => {
    expect(
      readModelOverrides([
        { key: 'ai.model.chat', value: ' admin/chat ' },
        { key: 'ai.model.unknown', value: 'x/y' },
        { key: 'ai.model.tone', value: '  ' },
        { key: 'other.chat', value: 'x/y' },
      ]),
    ).toEqual(new Map([['chat', 'admin/chat']]));
    expect(aiModelSettingKey('embedding')).toBe('ai.model.embedding');
  });

  it('uses an override, else the environment, and reads the overrides once per time to live', async () => {
    const settings = { find: jest.fn().mockResolvedValue([{ key: 'ai.model.chat', value: 'admin/chat' }]) };
    const service = new AiModelDefaultsService(settings);

    await expect(service.modelFor('chat')).resolves.toBe('admin/chat');
    await expect(service.modelFor('tag')).resolves.toBe('env/tag');
    await expect(service.modelFor('embedding')).resolves.toBe('openai/text-embedding-3-small');
    expect(settings.find).toHaveBeenCalledTimes(1);

    // Another replica's change shows once the copy expires, not before
    settings.find.mockResolvedValue([]);
    now += AI_MODEL_CACHE_TTL_MS - 1;
    await expect(service.modelFor('chat')).resolves.toBe('admin/chat');
    now += 1;
    await expect(service.modelFor('chat')).resolves.toBe('env/tag');
    expect(settings.find).toHaveBeenCalledTimes(2);
  });

  it('reads at once after this replica changed an override, and only once for calls made together', async () => {
    let answer: (rows: unknown[]) => void = () => undefined;
    const settings = {
      find: jest
        .fn()
        .mockResolvedValueOnce([])
        .mockImplementationOnce(() => new Promise((resolve) => (answer = resolve))),
    };
    const service = new AiModelDefaultsService(settings);
    await service.modelFor('chat');

    service.invalidate();
    const both = Promise.all([service.modelFor('chat'), service.modelFor('tone')]);
    answer([{ key: 'ai.model.chat', value: 'admin/chat' }]);

    await expect(both).resolves.toEqual(['admin/chat', 'env/tag']);
    expect(settings.find).toHaveBeenCalledTimes(2);
  });

  it('keeps what it knew when the database cannot be read, and tries again soon', async () => {
    const settings = {
      find: jest
        .fn()
        .mockRejectedValueOnce(new Error('down'))
        .mockResolvedValueOnce([{ key: 'ai.model.chat', value: 'admin/chat' }])
        .mockRejectedValueOnce('down'),
    };
    const service = new AiModelDefaultsService(settings);
    jest.spyOn(service['logger'], 'warn').mockImplementation(() => undefined);

    // Nothing known yet: the environment's model
    await expect(service.modelFor('chat')).resolves.toBe('env/tag');
    now += AI_MODEL_CACHE_RETRY_MS;
    await expect(service.modelFor('chat')).resolves.toBe('admin/chat');
    now += AI_MODEL_CACHE_TTL_MS;
    await expect(service.modelFor('chat')).resolves.toBe('admin/chat');
    expect(settings.find).toHaveBeenCalledTimes(3);
  });
});
