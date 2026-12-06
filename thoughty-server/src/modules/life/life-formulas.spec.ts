import { BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { assertAreaNotReadElsewhere, assertNotReadByFormula, resolveLifeFormula, saveLifeFormulaInputs } from './life-formulas';

describe('life formulas across the writer’s areas', () => {
  /** The writer's other metrics, and what their formulas read. */
  let others: { id: number; type: string; frequency: string; rollup?: string | null }[];
  let reads: { metricId: number; inputIds: number[] }[];
  const runner = {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('array_agg')) return reads;
      if (sql.includes('SELECT m.id, m.type, m.frequency, m.rollup')) return others;
      return [];
    }),
  };
  const target = { userId: 7, metricId: 20 as number | null, type: 'formula' as const, frequency: 'month' as const };

  beforeEach(() => {
    jest.clearAllMocks();
    others = [{ id: 1, type: 'number', frequency: 'month' }, { id: 2, type: 'number', frequency: 'month' }, { id: 21, type: 'formula', frequency: 'month' }];
    reads = [{ metricId: 21, inputIds: [1] }];
  });

  it('keeps a formula trimmed with the metrics it reads, and none for another type', async () => {
    await expect(resolveLifeFormula(runner, target, '  ratio({2}, {1}) * 100 ', null)).resolves.toEqual({ formula: 'ratio({2}, {1}) * 100', inputIds: [2, 1] });
    expect(runner.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_formulas', 7]);
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('WHERE a.user_id = $1 AND m.id <> $2'), [7, 20]);
    await expect(resolveLifeFormula(runner, target, undefined, '{21} + 1')).resolves.toEqual({ formula: '{21} + 1', inputIds: [21] });

    runner.query.mockClear();
    await expect(resolveLifeFormula(runner, { ...target, type: 'number' }, undefined, '{1}')).resolves.toEqual({ formula: null, inputIds: [] });
    await expect(resolveLifeFormula(runner, { ...target, type: 'number' }, null, null)).resolves.toEqual({ formula: null, inputIds: [] });
    expect(runner.query).not.toHaveBeenCalled();
  });

  it('refuses a formula on another type, a missing or unreadable formula, and a loop', async () => {
    await expectApiError(resolveLifeFormula(runner, { ...target, type: 'number' }, '{1}', null), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiError(resolveLifeFormula(runner, target, undefined, null), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expectApiError(resolveLifeFormula(runner, target, '{1} +', null), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expectApiError(resolveLifeFormula(runner, target, '{99}', null), BadRequestException, 'LIFE_FORMULA_INVALID');

    reads = [{ metricId: 21, inputIds: [20] }];
    await expectApiError(resolveLifeFormula(runner, target, '{21} * 2', null), BadRequestException, 'LIFE_FORMULA_LOOP');
    // A new metric is read by no formula yet
    await expect(resolveLifeFormula(runner, { ...target, metricId: null }, '{21} * 2', null)).resolves.toMatchObject({ inputIds: [21] });
  });

  it('reads a metric tracked more often bare only through its roll-up', async () => {
    others = [{ id: 5, type: 'number', frequency: 'day', rollup: null }, { id: 6, type: 'number', frequency: 'week', rollup: 'average' }];
    await expectApiError(resolveLifeFormula(runner, target, '{5} * 2', null), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expect(resolveLifeFormula(runner, target, 'sum({5}) + {6}', null)).resolves.toEqual({ formula: 'sum({5}) + {6}', inputIds: [5, 6] });
  });

  it('refuses to delete an area another area’s formula reads or whose log feeds another area’s metric', async () => {
    await expect(assertAreaNotReadElsewhere(runner, 3)).resolves.toBeUndefined();
    runner.query.mockResolvedValueOnce([{ name: 'Net worth' }] as never);
    await expectApiError(assertAreaNotReadElsewhere(runner, 3), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    runner.query.mockResolvedValueOnce([] as never).mockResolvedValueOnce([{ name: 'Travels' }] as never);
    await expectApiError(assertAreaNotReadElsewhere(runner, 3), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
  });

  it('passes on what is not a formula’s fault', async () => {
    runner.query.mockRejectedValueOnce(new Error('connection lost'));
    await expect(resolveLifeFormula(runner, target, '{1}', null)).rejects.toThrow('connection lost');
  });

  it('keeps the inputs in place of the earlier ones', async () => {
    await saveLifeFormulaInputs(runner, 20, [2, 1]);
    expect(runner.query).toHaveBeenNthCalledWith(1, 'DELETE FROM life_metric_inputs WHERE metric_id = $1', [20]);
    expect(runner.query).toHaveBeenNthCalledWith(2, expect.stringContaining('unnest($2::int[])'), [20, [2, 1]]);
    runner.query.mockClear();
    await saveLifeFormulaInputs(runner, 20, []);
    expect(runner.query).toHaveBeenCalledTimes(1);
  });

  it('refuses to let a metric go while a formula reads it, naming the formulas', async () => {
    await expect(assertNotReadByFormula(runner, 1)).resolves.toBeUndefined();
    runner.query.mockResolvedValueOnce([{ name: 'Savings rate' }, { name: 'Net worth' }] as never);
    const refused = assertNotReadByFormula(runner, 1);
    await expectApiError(refused, ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
  });
});
