import { AdminAiUsageService, AI_USAGE_TOP_WRITERS } from './admin-ai-usage.service';

describe('AdminAiUsageService', () => {
  const now = new Date('2026-11-30T09:00:00Z');
  const sums = (requests: number, tokens: number, cost: string) => ({
    requests,
    prompt_tokens: String(tokens - 10),
    completion_tokens: '10',
    reasoning_tokens: '0',
    total_tokens: String(tokens),
    cost,
  });

  it('reports the period per model, per task, per key and its top writers, by name and id only', async () => {
    const dataSource = {
      query: jest
        .fn()
        .mockResolvedValueOnce([{ model: 'openai/gpt-4o-mini', ...sums(3, 300, '0.003') }])
        .mockResolvedValueOnce([
          { task: 'chat', ...sums(2, 250, '0.0025') },
          { task: null, ...sums(1, 50, '0.0005') },
        ])
        .mockResolvedValueOnce([
          { key: 'server', ...sums(2, 200, '0.002') },
          { key: 'personal', ...sums(1, 100, '0.00100000') },
        ])
        .mockResolvedValueOnce([
          { id: '7', username: 'maya', ai_disabled: true, requests: 2, total_tokens: '200', cost: '0.002' },
        ]),
    };

    const report = await new AdminAiUsageService(dataSource as never).report(7, now);

    const since = new Date('2026-11-23T09:00:00Z');
    expect(dataSource.query.mock.calls.every(([, parameters]) => parameters[0].getTime() === since.getTime())).toBe(true);
    expect(dataSource.query.mock.calls[1][0]).toContain('GROUP BY task ORDER BY task IS NULL, total_tokens DESC');
    expect(dataSource.query.mock.calls[3][1]).toEqual([since, 'aiAccessDisabledAt', AI_USAGE_TOP_WRITERS]);
    expect(dataSource.query.mock.calls[3][0]).toContain('u.deleted_at IS NULL');
    expect(dataSource.query.mock.calls.map(([sql]) => sql).join()).not.toMatch(/content|title|body/);
    expect(report).toEqual({
      days: 7,
      since: since.toISOString(),
      totals: { requests: 3, promptTokens: 280, completionTokens: 20, reasoningTokens: 0, totalTokens: 300, cost: 0.003 },
      byModel: [
        { model: 'openai/gpt-4o-mini', requests: 3, promptTokens: 290, completionTokens: 10, reasoningTokens: 0, totalTokens: 300, cost: 0.003 },
      ],
      byTask: [
        expect.objectContaining({ task: 'chat', requests: 2, totalTokens: 250, cost: 0.0025 }),
        expect.objectContaining({ task: null, requests: 1, totalTokens: 50, cost: 0.0005 }),
      ],
      byKey: [
        expect.objectContaining({ key: 'server', requests: 2, totalTokens: 200 }),
        expect.objectContaining({ key: 'personal', requests: 1, cost: 0.001 }),
      ],
      topWriters: [{ id: 7, username: 'maya', aiDisabled: true, requests: 2, totalTokens: 200, cost: 0.002 }],
    });
  });

  it('reports nothing for a period without usage', async () => {
    const dataSource = { query: jest.fn().mockResolvedValue([]) };

    const report = await new AdminAiUsageService(dataSource as never).report(90);

    expect(report.totals).toEqual({ requests: 0, promptTokens: 0, completionTokens: 0, reasoningTokens: 0, totalTokens: 0, cost: 0 });
    expect(report).toEqual(expect.objectContaining({ days: 90, byModel: [], byTask: [], byKey: [], topWriters: [] }));
  });
});
