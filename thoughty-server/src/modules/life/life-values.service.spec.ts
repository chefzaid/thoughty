import { BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeValuesService } from './life-values.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';

describe('LifeValuesService', () => {
  let values: ReturnType<typeof repositoryDouble>;
  let metrics: { findOwn: jest.Mock };
  let counters: { counts: jest.Mock; isCounted: jest.Mock };
  let service: LifeValuesService;

  beforeEach(() => {
    values = repositoryDouble();
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    counters = { counts: jest.fn().mockResolvedValue(new Map()), isCounted: jest.fn().mockResolvedValue(false) };
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    service = new LifeValuesService(values.repository as never, areas as never, metrics as never, counters as never, calendarDouble() as never);
  });

  it('lists the area’s values named by their metric’s period, no data left out', async () => {
    values.repository.query.mockResolvedValue([
      { metricId: 12, frequency: 'month', periodStart: '2026-03-01', numberValue: '0.000000', choiceValue: null, textValue: null, notApplicable: false },
      { metricId: 14, frequency: 'year', periodStart: '2025-01-01', numberValue: null, choiceValue: null, textValue: null, notApplicable: true },
      { metricId: 15, frequency: 'week', periodStart: '2026-03-02', numberValue: null, choiceValue: 2, textValue: null, notApplicable: false },
      { metricId: 16, frequency: 'quarter', periodStart: '2026-04-01', numberValue: null, choiceValue: null, textValue: 'Moved', notApplicable: false },
    ]);

    await expect(service.list(7, 3)).resolves.toEqual({
      values: [
        { metricId: 12, period: '2026-03', value: 0, text: null, notApplicable: false, counted: false },
        { metricId: 14, period: '2025', value: null, text: null, notApplicable: true, counted: false },
        { metricId: 15, period: '2026-03-02', value: 2, text: null, notApplicable: false, counted: false },
        { metricId: 16, period: '2026-Q2', value: null, text: 'Moved', notApplicable: false, counted: false },
      ],
    });
    expect(values.repository.query).toHaveBeenCalledWith(expect.stringContaining('WHERE m.area_id = $1'), [3]);
    expect(counters.counts).not.toHaveBeenCalled();
  });

  it('lists a counter’s counted periods in place of a count typed before they had entries, in the metrics’ order', async () => {
    values.repository.query
      .mockResolvedValueOnce([
        { metricId: 20, frequency: 'month', periodStart: '2019-05-01', numberValue: '3.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 20, frequency: 'month', periodStart: '2026-03-01', numberValue: '9.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 12, frequency: 'month', periodStart: '2026-03-01', numberValue: '4.000000', choiceValue: null, textValue: null, notApplicable: false },
      ])
      .mockResolvedValueOnce([{ id: 20, frequency: 'month', type: 'counter' }, { id: 12, frequency: 'month', type: 'rating' }]);
    counters.counts.mockResolvedValue(new Map([[20, new Map([['2026-03-01', 2], ['2026-02-01', 0]])]]));

    const { values: listed } = await service.list(7, 3);

    expect(counters.counts).toHaveBeenCalledWith(7, [20]);
    expect(listed.map((value) => [value.metricId, value.period, value.value, value.counted])).toEqual([
      [20, '2019-05', 3, false],
      [20, '2026-02', 0, true],
      [20, '2026-03', 2, true],
      [12, '2026-03', 4, false],
    ]);
  });

  it('refuses a count typed in a counter’s period that has entries, and takes one in a period without any', async () => {
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'counter', minValue: '0', maxValue: null, labels: [] }));
    counters.isCounted.mockResolvedValueOnce(true);
    await expectApiError(service.set(7, 12, '2026-03', { value: 2 }), ConflictException, 'LIFE_COUNTER_COUNTED');
    expect(counters.isCounted).toHaveBeenCalledWith(7, 'month', '2026-03-01');

    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2019-03-01', numberValue: '2.000000', choiceValue: null, textValue: null, notApplicable: false }]);
    await expect(service.set(7, 12, '2019-03', { value: 2 })).resolves.toMatchObject({ value: 2, counted: false });
    await expectApiError(service.set(7, 12, '2019-03', { value: 1.5 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
  });

  it('refuses a value typed for a formula, which is calculated, and clearing one', async () => {
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'formula', minValue: null, maxValue: null, formula: '{1} * 2' }));
    await expectApiError(service.set(7, 12, '2026-03', { value: 2 }), ConflictException, 'LIFE_FORMULA_CALCULATED');
    await expectApiError(service.clear(7, 12, '2026-03'), ConflictException, 'LIFE_FORMULA_CALCULATED');
    expect(values.repository.delete).not.toHaveBeenCalled();
  });

  it('records a value or not applicable for the period, replacing what it held', async () => {
    const stored = (row: object) => [{ metricId: 12, periodStart: '2026-03-01', numberValue: null, choiceValue: null, textValue: null, notApplicable: false, ...row }];
    values.repository.query.mockResolvedValue(stored({ numberValue: '4.000000' }));
    await expect(service.set(7, 12, '2026-03', { value: 4 })).resolves.toEqual({ metricId: 12, period: '2026-03', value: 4, text: null, notApplicable: false, counted: false });
    expect(values.repository.query).toHaveBeenCalledWith(expect.stringContaining('ON CONFLICT (metric_id, period_start)'), [12, '2026-03-01', '4', null, null, false]);

    values.repository.query.mockResolvedValue(stored({ periodStart: '2026-04-01', notApplicable: true }));
    await expect(service.set(7, 12, '2026-04', { notApplicable: true })).resolves.toMatchObject({ value: null, notApplicable: true });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-04-01', null, null, null, true]);
  });

  it('keeps a choice’s option in its own column and a text metric’s words in theirs', async () => {
    const options = [{ value: 1, label: 'Push' }, { value: 3, label: 'Legs' }];
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'choice', frequency: 'week', minValue: null, maxValue: null, labels: options }));
    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2026-03-02', numberValue: null, choiceValue: 3, textValue: null, notApplicable: false }]);
    await expect(service.set(7, 12, '2026-03-02', { value: 3 })).resolves.toMatchObject({ period: '2026-03-02', value: 3 });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-03-02', null, 3, null, false]);
    await expectApiError(service.set(7, 12, '2026-03-02', { value: 2 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');

    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'text', frequency: 'quarter', minValue: null, maxValue: null, labels: [] }));
    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2026-01-01', numberValue: null, choiceValue: null, textValue: 'New job', notApplicable: false }]);
    await expect(service.set(7, 12, '2026-Q1', { text: 'New job' })).resolves.toMatchObject({ period: '2026-Q1', value: null, text: 'New job' });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-01-01', null, null, 'New job', false]);
    await expectApiError(service.set(7, 12, '2026-Q1', { value: 1 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
  });

  it('refuses words for a metric that takes a number, and a value with words', async () => {
    await expectApiError(service.set(7, 12, '2026-03', { text: 'Great' }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    await expectApiError(service.set(7, 12, '2026-03', { value: 3, text: 'Great' }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(service.set(7, 12, '2026-03', {}), BadRequestException, 'VALIDATION_FAILED');
  });

  it('refuses a value off the scale, both a value and not applicable, a period of another shape, and an archived metric', async () => {
    await expectApiError(service.set(7, 12, '2026-03', { value: 6 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    await expectApiError(service.set(7, 12, '2026-03', { value: 3, notApplicable: true }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(service.set(7, 12, '2026', { value: 3 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    metrics.findOwn.mockResolvedValue(happinessMetric({ archivedAt: new Date() }));
    await expectApiError(service.set(7, 12, '2026-03', { value: 3 }), ConflictException, 'LIFE_METRIC_ARCHIVED');
    await expectApiError(service.clear(7, 12, '2026-03'), ConflictException, 'LIFE_METRIC_ARCHIVED');
    expect(values.repository.query).not.toHaveBeenCalled();
  });

  it('leaves a period without data', async () => {
    await expect(service.clear(7, 12, '2026-03')).resolves.toEqual({ success: true });
    expect(values.repository.delete).toHaveBeenCalledWith({ metricId: 12, periodStart: '2026-03-01' });
  });
});
