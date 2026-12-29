import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';
import { LifeValueBatchService } from './life-value-batch';
import { valueColumns } from './life-value-cells';
import { definitionOf } from './life-metric-definition';
import { happinessMetric, repositoryDouble } from './life.test-helpers';

describe('LifeValueBatchService', () => {
  let metrics: ReturnType<typeof repositoryDouble>;
  let counters: { counts: jest.Mock; moods: jest.Mock };
  let logFeeds: { sums: jest.Mock };
  let service: LifeValueBatchService;
  const getMany = jest.fn();

  beforeEach(() => {
    metrics = repositoryDouble();
    Object.assign(metrics.queryBuilder, { getMany });
    getMany.mockResolvedValue([
      happinessMetric(),
      happinessMetric({ id: 13, name: 'Mood', type: 'choice', minValue: null, maxValue: null, labels: [{ value: 1, label: 'Calm' }, { value: 2, label: 'Busy' }] }),
      happinessMetric({ id: 14, name: 'Plans', type: 'text', frequency: 'year', minValue: null, maxValue: null }),
      happinessMetric({ id: 15, name: 'Old', archivedAt: new Date('2026-01-01T00:00:00Z') }),
      happinessMetric({ id: 16, name: 'Score', type: 'formula', minValue: null, maxValue: null }),
      happinessMetric({ id: 17, name: 'Friends', type: 'counter', minValue: null, maxValue: null }),
      happinessMetric({ id: 18, name: 'Travels', type: 'log', frequency: 'year', minValue: null, maxValue: null }),
    ]);
    counters = { counts: jest.fn().mockResolvedValue(new Map([[17, new Map([['2026-03-01', 2]])]])), moods: jest.fn().mockResolvedValue(new Map()) };
    logFeeds = { sums: jest.fn().mockResolvedValue(new Map([[18, new Map([['2025-01-01', 900]])]])) };
    metrics.manager.query.mockReset().mockResolvedValue([]);
    service = new LifeValueBatchService(metrics.repository as never, counters as never, logFeeds as never, calendarDouble() as never);
  });

  it('records the cells the metrics take, with what each held before, and reports the others without stopping', async () => {
    metrics.manager.query.mockResolvedValueOnce([
      { metricId: 12, periodStart: '2026-01-01', numberValue: '2.000000', choiceValue: null, textValue: null, notApplicable: false, marker: 'flu', coverage: '0.5000' },
      { metricId: 12, periodStart: '2026-04-01', numberValue: null, choiceValue: null, textValue: null, notApplicable: true, marker: null, coverage: null },
    ]);

    const answer = await service.setMany(7, {
      cells: [
        { metricId: 12, period: '2026-01', value: 4 },
        { metricId: 13, period: '2026-02', value: 2, marker: 'moved', coverage: 0.5 },
        { metricId: 14, period: '2026', text: 'Move' },
        { metricId: 12, period: '2026-02', notApplicable: true },
        { metricId: 12, period: '2026-04' },
        { metricId: 99, period: '2026-01', value: 1 },
        { metricId: 12, period: '2026-13', value: 1 },
        { metricId: 15, period: '2026-01', value: 1 },
        { metricId: 16, period: '2026-01', value: 1 },
        { metricId: 17, period: '2026-03', value: 1 },
        { metricId: 17, period: '2026-04', value: 1 },
        { metricId: 18, period: '2025', value: 1 },
        { metricId: 12, period: '2026-05', value: 9 },
        { metricId: 14, period: '2025', value: 3 },
        { metricId: 12, period: '2026-06', value: 1, text: 'Two' },
        { metricId: 12, period: '2026-01', value: 5 },
        { metricId: 12, period: '2026-07', marker: 'alone' },
      ],
    });

    expect(answer.saved).toEqual([
      { metricId: 12, period: '2026-01', before: { value: 2, text: null, notApplicable: false, marker: 'flu', coverage: 0.5 }, after: { value: 4, text: null, notApplicable: false } },
      { metricId: 13, period: '2026-02', before: null, after: { value: 2, text: null, notApplicable: false, marker: 'moved', coverage: 0.5 } },
      { metricId: 14, period: '2026', before: null, after: { value: null, text: 'Move', notApplicable: false } },
      { metricId: 12, period: '2026-02', before: null, after: { value: null, text: null, notApplicable: true } },
      { metricId: 12, period: '2026-04', before: { value: null, text: null, notApplicable: true }, after: null },
      { metricId: 17, period: '2026-04', before: null, after: { value: 1, text: null, notApplicable: false } },
    ]);
    expect(answer.refused.map((cell) => [cell.metricId, cell.period, cell.code])).toEqual([
      [99, '2026-01', 'LIFE_METRIC_NOT_FOUND'],
      [12, '2026-13', 'LIFE_PERIOD_INVALID'],
      [15, '2026-01', 'LIFE_METRIC_ARCHIVED'],
      [16, '2026-01', 'LIFE_FORMULA_CALCULATED'],
      [17, '2026-03', 'LIFE_COUNTER_COUNTED'],
      [18, '2025', 'LIFE_LOG_FED'],
      [12, '2026-05', 'LIFE_VALUE_OUT_OF_RANGE'],
      [14, '2025', 'LIFE_VALUE_OUT_OF_RANGE'],
      [12, '2026-06', 'VALIDATION_FAILED'],
      [12, '2026-01', 'VALIDATION_FAILED'],
      [12, '2026-07', 'VALIDATION_FAILED'],
    ]);
    // Only the writer's metrics, whose counted and fed periods are read once
    expect(metrics.queryBuilder.where).toHaveBeenCalledWith('metric.id IN (:...ids) AND area.user_id = :userId', { ids: [12, 13, 14, 99, 15, 16, 17, 18], userId: 7 });
    expect(counters.counts).toHaveBeenCalledWith(7, [17]);
    expect(logFeeds.sums).toHaveBeenCalledWith(7, [18]);
    // One read of what they held, one write of the values, one removal of the periods left empty, in one transaction
    expect(metrics.repository.manager.transaction).toHaveBeenCalledTimes(1);
    expect(metrics.manager.query).toHaveBeenNthCalledWith(1, expect.stringContaining('FOR UPDATE OF v'), [[12, 13, 14, 12, 12, 17], ['2026-01-01', '2026-02-01', '2026-01-01', '2026-02-01', '2026-04-01', '2026-04-01']]);
    expect(metrics.manager.query).toHaveBeenNthCalledWith(2, expect.stringContaining('ON CONFLICT (metric_id, period_start)'), [
      [12, 13, 14, 12, 17],
      ['2026-01-01', '2026-02-01', '2026-01-01', '2026-02-01', '2026-04-01'],
      ['4', null, null, null, '1'],
      [null, 2, null, null, null],
      [null, null, 'Move', null, null],
      [false, false, false, true, false],
      [null, 'moved', null, null, null],
      [null, '0.5', null, null, null],
    ]);
    expect(metrics.manager.query).toHaveBeenNthCalledWith(3, expect.stringContaining('DELETE FROM life_metric_values'), [[12], ['2026-04-01']]);
  });

  it('writes nothing when every cell is refused, and only what it must otherwise', async () => {
    await expect(service.setMany(7, { cells: [{ metricId: 16, period: '2026-01', value: 1 }] })).resolves.toEqual({
      saved: [],
      refused: [{ metricId: 16, period: '2026-01', code: 'LIFE_FORMULA_CALCULATED' }],
    });
    expect(metrics.repository.manager.transaction).not.toHaveBeenCalled();

    await service.setMany(7, { cells: [{ metricId: 12, period: '2026-01' }] });
    expect(metrics.manager.query).toHaveBeenCalledTimes(2);
    expect(metrics.manager.query).toHaveBeenLastCalledWith(expect.stringContaining('DELETE FROM'), [[12], ['2026-01-01']]);
  });

  it('lets an error other than a period’s shape through', async () => {
    const calendar = { effective: jest.fn().mockResolvedValue({ weekStart: 'monday' }) };
    service = new LifeValueBatchService(metrics.repository as never, counters as never, logFeeds as never, calendar as never);
    getMany.mockResolvedValue([happinessMetric({ frequency: 'bogus' as never })]);
    await expect(service.setMany(7, { cells: [{ metricId: 12, period: '2026-01', value: 1 }] })).rejects.toThrow(TypeError);
  });
});

describe('valueColumns', () => {
  const rating = definitionOf(happinessMetric());

  it('says no data for nothing given, and refuses two of a value, a text and not applicable', () => {
    expect(valueColumns(rating, {})).toBeNull();
    expect(valueColumns(rating, { value: null, text: null, notApplicable: false })).toBeNull();
    expect(valueColumns(rating, { value: 3, notApplicable: true })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { text: 'Good' })).toBe('LIFE_VALUE_OUT_OF_RANGE');
    expect(valueColumns(rating, { value: 3 })).toEqual({ numberValue: '3', choiceValue: null, textValue: null, notApplicable: false, marker: null, coverage: null });
    expect(valueColumns(rating, { value: 3, marker: '' })).toMatchObject({ numberValue: '3', marker: '', coverage: null });
    expect(valueColumns(rating, { value: 3, coverage: 0.5 })).toMatchObject({ numberValue: '3', coverage: '0.5' });
    expect(valueColumns(rating, { value: 3, coverage: 1 })).toMatchObject({ numberValue: '3', coverage: null });
    expect(valueColumns(rating, { value: 3, coverage: 0 })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { value: 3, coverage: 1.5 })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { notApplicable: true, coverage: 0.5 })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { coverage: 0.5 })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { marker: 'breakup' })).toBe('VALIDATION_FAILED');
    expect(valueColumns(rating, { marker: null, coverage: null })).toBeNull();
  });
});
