import { AiUsageService } from './ai-usage.service';

describe('AiUsageService', () => {
  const queryBuilder: Record<string, jest.Mock> = {};
  const repository = {
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  let service: AiUsageService;

  beforeEach(() => {
    jest.clearAllMocks();
    for (const method of ['select', 'addSelect', 'where', 'andWhere', 'groupBy']) {
      queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
    }
    queryBuilder.getRawOne = jest.fn();
    queryBuilder.getRawMany = jest.fn().mockResolvedValue([]);
    repository.createQueryBuilder.mockReturnValue(queryBuilder);
    service = new AiUsageService(repository as never);
  });

  it('stores only bounded numerical usage metadata, with the task that made the call', async () => {
    await service.recordResponse({ userId: 7, source: 'personal', task: 'chat' }, 'fallback/model', {
      model: 'provider/model',
      choices: [{ message: { content: 'private completion' } }],
      usage: {
        prompt_tokens: 120,
        completion_tokens: 30,
        total_tokens: 150,
        cost: 0.0042,
        completion_tokens_details: { reasoning_tokens: 8 },
      },
    });

    expect(repository.save).toHaveBeenCalledWith({
      userId: 7,
      credentialSource: 'personal',
      task: 'chat',
      model: 'provider/model',
      promptTokens: 120,
      completionTokens: 30,
      reasoningTokens: 8,
      totalTokens: 150,
      cost: '0.0042',
    });
    expect(JSON.stringify(repository.save.mock.calls[0][0])).not.toContain('private completion');
  });

  it('ignores responses without usage and sanitizes invalid counters', async () => {
    await service.recordResponse({ userId: 7, source: 'server', task: 'tag' }, 'model', { choices: [] });
    expect(repository.save).not.toHaveBeenCalled();

    await service.recordResponse({ userId: 7, source: 'server', task: 'tag' }, 'model', {
      usage: { prompt_tokens: -1, completion_tokens: '10', total_tokens: 0, cost: Number.NaN },
    });
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        cost: '0',
      }),
    );
  });

  it('aggregates personal usage over the bounded dashboard period, in all and per task', async () => {
    queryBuilder.getRawOne.mockResolvedValue({
      promptTokens: '1000',
      completionTokens: '250',
      reasoningTokens: '40',
      totalTokens: '1250',
      cost: '0.125',
      requests: '6',
    });
    queryBuilder.getRawMany.mockResolvedValue([
      { task: null, requests: '4', totalTokens: '200', cost: '0.02' },
      { task: 'tag', requests: '1', totalTokens: '50', cost: '0.005' },
      { task: 'chat', requests: '1', totalTokens: '1000', cost: '0.1' },
      { task: 'summary', requests: '4', totalTokens: '200', cost: '0' },
      { task: 'book', requests: '2', totalTokens: '200', cost: '0' },
    ]);

    await expect(service.getPersonalUsage(7)).resolves.toEqual({
      promptTokens: 1000,
      completionTokens: 250,
      reasoningTokens: 40,
      totalTokens: 1250,
      cost: 0.125,
      requests: 6,
      periodDays: 30,
      byTask: [
        { task: 'chat', requests: 1, totalTokens: 1000, cost: 0.1 },
        { task: 'summary', requests: 4, totalTokens: 200, cost: 0 },
        { task: 'book', requests: 2, totalTokens: 200, cost: 0 },
        { task: 'tag', requests: 1, totalTokens: 50, cost: 0.005 },
        { task: null, requests: 4, totalTokens: 200, cost: 0.02 },
      ],
    });
    expect(queryBuilder.groupBy).toHaveBeenCalledWith('usage.task');
    expect(queryBuilder.where).toHaveBeenCalledWith('usage.user_id = :userId', { userId: 7 });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith('usage.credential_source = :source', {
      source: 'personal',
    });
  });

  it('does not fail an AI request when usage persistence fails', async () => {
    const loggerSpy = jest.spyOn((service as any).logger, 'warn').mockImplementation();
    repository.save.mockRejectedValue(new Error('database unavailable'));

    await expect(
      service.reporter({ userId: 7, source: 'personal', task: 'writing' })({ usage: { total_tokens: 1 } }, 'model'),
    ).resolves.toBeUndefined();
    expect(loggerSpy).toHaveBeenCalled();
  });

  it('records speech-to-text input and output token aliases', async () => {
    await service.recordResponse({ userId: 7, source: 'personal', task: 'transcription' }, 'openai/whisper-large-v3', {
      usage: { input_tokens: 30, output_tokens: 8, total_tokens: 38, cost: 0.002 },
    });

    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        promptTokens: 30,
        completionTokens: 8,
        totalTokens: 38,
        task: 'transcription',
      }),
    );
  });

  it('records the moderation pre-check for no writer', async () => {
    await service.recordResponse({ userId: null, source: 'server', task: 'moderation' }, 'm/precheck', {
      usage: { total_tokens: 12 },
    });

    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, credentialSource: 'server', task: 'moderation', totalTokens: 12 }),
    );
  });
});
