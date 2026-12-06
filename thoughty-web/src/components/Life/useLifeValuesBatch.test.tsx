import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValueCellInput, LifeValueList } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { lifeServiceMock, ok, refused } from './life.test-helpers';
import { LIFE_VALUE_BATCH_LIMIT, useLifeValuesBatch, type LifeValueWrite } from './useLife';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

let life: ReturnType<typeof lifeServiceMock>;
const recordAll = async (cells: LifeValueCellInput[]) => ok({
  saved: cells.map((cell) => ({ metricId: cell.metricId, period: cell.period, before: null, after: cell.value === undefined ? null : { value: cell.value ?? null, text: null, notApplicable: false } })),
  refused: [],
});

function setup() {
  const client = createTestQueryClient();
  client.setQueryData<LifeValueList>(['life', 'values', 1], { values: [
    { metricId: 6, period: '2026-01', value: 1, text: null, notApplicable: false, counted: false },
    { metricId: 6, period: '2026-02', value: 2, text: null, notApplicable: false, counted: false },
  ] });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, save: renderHook(() => useLifeValuesBatch(), { wrapper }).result.current };
}

describe('useLifeValuesBatch', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.setValues.mockImplementation(recordAll);
  });

  it('sends 200 periods to a request, as values, texts, not applicable or nothing, and puts what was recorded into the values held', async () => {
    const { client, save } = setup();
    const writes: LifeValueWrite[] = [
      { metricId: 6, period: '2026-01', value: { value: 4, text: null, notApplicable: false } },
      { metricId: 6, period: '2026-02', value: null },
      { metricId: 8, period: '2026', value: { value: null, text: 'Lisbon', notApplicable: false } },
      { metricId: 6, period: '2026-03', value: { value: null, text: null, notApplicable: true } },
      ...Array.from({ length: LIFE_VALUE_BATCH_LIMIT }, (_, index) => ({ metricId: 9, period: String(1900 + index), value: { value: index, text: null, notApplicable: false } })),
    ];
    const outcome = await save(writes);
    expect(life.setValues).toHaveBeenCalledTimes(2);
    expect(life.setValues.mock.calls[0]?.[0].slice(0, 4)).toEqual([
      { metricId: 6, period: '2026-01', value: 4 },
      { metricId: 6, period: '2026-02' },
      { metricId: 8, period: '2026', text: 'Lisbon' },
      { metricId: 6, period: '2026-03', notApplicable: true },
    ]);
    expect(life.setValues.mock.calls[1]?.[0]).toHaveLength(4);
    expect(outcome.saved).toHaveLength(writes.length);
    expect(outcome.error).toBeNull();
    // Only the metrics the area's values hold are put in at once; the rest come when they are read again
    expect(client.getQueryData<LifeValueList>(['life', 'values', 1])?.values.map((value) => [value.period, value.value])).toEqual([['2026-01', 4]]);
  });

  it('stops at a request that fails, saying why, and changes nothing when nothing was recorded', async () => {
    const { client, save } = setup();
    life.setValues.mockResolvedValueOnce(refused('lifeValueSaveFailed'));
    const outcome = await save(Array.from({ length: LIFE_VALUE_BATCH_LIMIT + 1 }, (_, index) => ({ metricId: 9, period: String(1900 + index), value: null })));
    expect(outcome).toEqual({ saved: [], refused: [], error: 'lifeValueSaveFailed' });
    expect(life.setValues).toHaveBeenCalledTimes(1);
    expect(client.getQueryData<LifeValueList>(['life', 'values', 1])?.values).toHaveLength(2);
    life.setValues.mockResolvedValueOnce({ data: null, error: null });
    await expect(save([{ metricId: 9, period: '1900', value: null }])).resolves.toMatchObject({ error: 'lifeValueSaveFailed' });
  });
});
