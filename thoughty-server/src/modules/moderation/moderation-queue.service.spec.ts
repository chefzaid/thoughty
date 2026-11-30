import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { DEADLINE_BATCH_SIZE, ModerationQueueService, PRECHECK_BATCH_SIZE } from './moderation-queue.service';
import { modelDefaultsWith } from '@/modules/ai/ai-model-defaults.test-helpers';

describe('ModerationQueueService', () => {
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  const dataSource = { query: jest.fn() };
  const pending = [
    { id: 1, reason: 'violence', title: null, content: 'Threat', ai_readable: true },
    { id: 2, reason: 'spam', title: 'Ad', content: 'Buy', ai_readable: false },
  ];
  const updates = () =>
    dataSource.query.mock.calls.filter(([sql]) => String(sql).includes('UPDATE entry_reports')).map(([, parameters]) => parameters);

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-shared';
    globalThis.fetch = jest.fn(async () =>
      Response.json({ choices: [{ message: { content: '{"severity":"high","rationale":"A threat."}' } }] }),
    ) as never;
  });

  afterAll(() => {
    process.env = env;
    globalThis.fetch = originalFetch;
  });

  it('checks the reports waiting, oldest first, and leaves unchecked those of a diary kept from AI', async () => {
    dataSource.query.mockResolvedValueOnce(pending).mockResolvedValue([]);

    await expect(new ModerationQueueService(dataSource as never, featureFlagsWith(), modelDefaultsWith()).precheckPending()).resolves.toBe(2);

    expect(dataSource.query.mock.calls[0]).toEqual([expect.stringContaining("WHERE r.ai_status = 'pending'"), [PRECHECK_BATCH_SIZE]]);
    expect(dataSource.query.mock.calls[0][0]).toContain('(NOT e.diary_ai_off AND NOT e.diary_ai_ask) AS ai_readable');
    expect(updates()).toEqual([
      [1, 'checked', 'high', 'A threat.', 'openai/gpt-4o-mini'],
      [2, 'not_checked', null, null, null],
    ]);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('records each answer’s usage for the moderation task on the deployment’s key, for no writer', async () => {
    dataSource.query.mockResolvedValueOnce(pending).mockResolvedValue([]);
    const reported = jest.fn().mockResolvedValue(undefined);
    const usage = { reporter: jest.fn().mockReturnValue(reported) };

    await new ModerationQueueService(dataSource as never, featureFlagsWith(), modelDefaultsWith(), usage as never).precheckPending();

    expect(usage.reporter).toHaveBeenCalledWith({ userId: null, source: 'server', task: 'moderation' });
    expect(reported).toHaveBeenCalledTimes(1);
    expect(reported).toHaveBeenCalledWith(expect.anything(), 'openai/gpt-4o-mini');
  });

  it('checks with the model an admin chose for the moderation task', async () => {
    dataSource.query.mockResolvedValueOnce(pending.slice(0, 1)).mockResolvedValue([]);

    await new ModerationQueueService(dataSource as never, featureFlagsWith(), modelDefaultsWith({ moderation: 'admin/mod' })).precheckPending();

    expect(updates()).toEqual([[1, 'checked', 'high', 'A threat.', 'admin/mod']]);
  });

  it('leaves every report unchecked with the ai flag off, and does nothing with none waiting', async () => {
    dataSource.query.mockResolvedValueOnce(pending).mockResolvedValue([]);
    await new ModerationQueueService(dataSource as never, featureFlagsWith({ ai: false }), modelDefaultsWith()).precheckPending();
    expect(updates().map((parameters) => (parameters as unknown[])[1])).toEqual(['not_checked', 'not_checked']);
    expect(globalThis.fetch).not.toHaveBeenCalled();

    dataSource.query.mockReset().mockResolvedValue([]);
    await expect(new ModerationQueueService(dataSource as never, featureFlagsWith(), modelDefaultsWith()).precheckPending()).resolves.toBe(0);
    expect(dataSource.query).toHaveBeenCalledTimes(1);
  });

  it('settles the deadlines that passed, counting the entries it hid', async () => {
    const now = new Date('2026-12-03T00:00:00Z');
    dataSource.query.mockResolvedValueOnce([{ settled: '3', hidden: '2' }]).mockResolvedValueOnce([]);
    const queue = new ModerationQueueService(dataSource as never, featureFlagsWith(), modelDefaultsWith());

    await expect(queue.hideOverdue(now)).resolves.toEqual({ settled: 3, hidden: 2 });
    expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining("SET moderation_status = 'hidden'"), [
      now,
      DEADLINE_BATCH_SIZE,
    ]);
    await expect(queue.hideOverdue(now)).resolves.toEqual({ settled: 0, hidden: 0 });
  });
});
