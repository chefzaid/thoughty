import { AdminAiModelsService } from './admin-ai-models.service';

describe('AdminAiModelsService', () => {
  const env = { ...process.env };
  const code = (expected: string) => expect.objectContaining({ response: expect.objectContaining({ code: expected }) });
  const updatedAt = new Date('2026-11-30T09:00:00Z');

  /** A data source whose overrides are `rows` and whose transaction hands over `manager`. */
  const setup = (rows: unknown[], managerAnswers: unknown[] = []) => {
    const manager = { query: jest.fn() };
    for (const answer of managerAnswers) manager.query.mockResolvedValueOnce(answer);
    manager.query.mockResolvedValue([]);
    const dataSource = {
      query: jest.fn().mockResolvedValue(rows),
      transaction: jest.fn(async (work: (m: typeof manager) => unknown) => work(manager)),
    };
    const modelDefaults = { invalidate: jest.fn() };
    return { manager, dataSource, modelDefaults, service: new AdminAiModelsService(dataSource as never, modelDefaults as never) };
  };

  beforeEach(() => {
    process.env.OPENROUTER_TAG_MODEL = 'env/tag';
    delete process.env.OPENROUTER_EMBEDDING_MODEL;
    delete process.env.OPENROUTER_MODERATION_MODEL;
  });

  afterEach(() => {
    process.env = { ...env };
  });

  it('lists every task with its model in effect and where it comes from', async () => {
    const { service, dataSource } = setup([
      { key: 'ai.model.chat', value: 'admin/chat', updated_at: updatedAt, updated_by: 'owner' },
      { key: 'ai.model.moderation', value: 'admin/mod', updated_at: updatedAt, updated_by: null },
    ]);

    const { tasks, cacheSeconds } = await service.list();

    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining('FROM app_settings'), ['ai.model.%']);
    expect(cacheSeconds).toBe(30);
    expect(tasks.map((task) => task.task)).toEqual([
      'tag', 'writing', 'chat', 'tone', 'summary', 'prompt', 'book', 'embedding', 'transcription', 'moderation',
    ]);
    expect(tasks[0]).toEqual({
      task: 'tag',
      model: 'env/tag',
      source: 'environment',
      environmentModel: 'env/tag',
      environmentVariable: 'OPENROUTER_TAG_MODEL',
      writerChoice: true,
      override: null,
    });
    expect(tasks[2]).toEqual(
      expect.objectContaining({
        model: 'admin/chat',
        source: 'override',
        environmentModel: 'env/tag',
        override: { model: 'admin/chat', updatedAt: updatedAt.toISOString(), updatedBy: 'owner' },
      }),
    );
    expect(tasks[7]).toEqual(
      expect.objectContaining({ task: 'embedding', source: 'default', environmentVariable: null, writerChoice: false }),
    );
    expect(tasks[9]).toEqual(expect.objectContaining({ task: 'moderation', model: 'admin/mod', writerChoice: false }));
  });

  it('sets an override with its row in the log, and forgets this replica’s copy', async () => {
    const { service, manager, modelDefaults } = setup([], [[{ value: 'old/chat' }]]);

    await expect(service.set(1, 'chat', 'new/chat')).resolves.toEqual(expect.objectContaining({ task: 'chat' }));

    expect(manager.query.mock.calls[0]).toEqual([expect.stringContaining('FOR UPDATE'), ['ai.model.chat']]);
    expect(manager.query.mock.calls[1]).toEqual([expect.stringContaining('ON CONFLICT (key) DO UPDATE'), ['ai.model.chat', 'new/chat', 1]]);
    expect(manager.query.mock.calls[2]).toEqual([expect.stringContaining("'ai_model_set'"), [1, 'chat', 'old/chat', 'new/chat']]);
    expect(modelDefaults.invalidate).toHaveBeenCalled();
  });

  it('logs nothing when the model is the one already set, and the first override with none before', async () => {
    const same = setup([], [[{ value: 'new/chat' }]]);
    await same.service.set(1, 'chat', 'new/chat');
    expect(same.manager.query).toHaveBeenCalledTimes(1);

    const first = setup([], [[]]);
    await first.service.set(1, 'tone', 'new/tone');
    expect(first.manager.query.mock.calls[2][1]).toEqual([1, 'tone', null, 'new/tone']);
  });

  it('clears an override with the model it had in the log, and refuses a task without one', async () => {
    const cleared = setup([], [[[{ value: 'old/chat' }], 1]]);
    await expect(cleared.service.clear(1, 'chat')).resolves.toEqual(expect.objectContaining({ source: 'environment' }));
    expect(cleared.manager.query.mock.calls[1]).toEqual([expect.stringContaining("'ai_model_clear'"), [1, 'chat', 'old/chat']]);
    expect(cleared.modelDefaults.invalidate).toHaveBeenCalled();

    const none = setup([], [[[], 0]]);
    await expect(none.service.clear(1, 'chat')).rejects.toEqual(code('ADMIN_AI_MODEL_NOT_OVERRIDDEN'));
    expect(none.manager.query).toHaveBeenCalledTimes(1);
    expect(none.modelDefaults.invalidate).not.toHaveBeenCalled();
  });
});
