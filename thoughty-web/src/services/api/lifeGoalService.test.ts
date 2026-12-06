import { describe, expect, it, vi } from 'vitest';

import { createLifeGoalService } from './lifeGoalService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeGoalService', () => {
  it('reads, sets, changes and lets goals go at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeGoalService(authFetch);

    await service.goals();
    await service.createGoal({ metricId: 12, measure: 'average', comparison: 'at_least', target: 4, span: 'year' });
    await service.updateGoal(3, { target: 3.5 });
    await service.deleteGoal(3);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/goals', undefined, undefined],
      ['/api/life/goals', 'POST', '{"metricId":12,"measure":"average","comparison":"at_least","target":4,"span":"year"}'],
      ['/api/life/goals/3', 'PATCH', '{"target":3.5}'],
      ['/api/life/goals/3', 'DELETE', undefined],
    ]);
  });

  it('gives the API error code to translate, or a translation key when the request fails', async () => {
    const invalid = new Response(JSON.stringify({ statusCode: 400, message: 'No', code: 'LIFE_GOAL_INVALID' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    const service = createLifeGoalService(vi.fn().mockResolvedValueOnce(invalid).mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.createGoal({ logId: 4, measure: 'count', comparison: 'at_least', target: 20, span: 'year' })).resolves.toEqual({ data: null, error: 'apiError_LIFE_GOAL_INVALID' });
    await expect(service.goals()).resolves.toEqual({ data: null, error: 'lifeLoadFailed' });
    await expect(service.deleteGoal(3)).resolves.toEqual({ data: null, error: 'lifeDeleteFailed' });
  });
});
