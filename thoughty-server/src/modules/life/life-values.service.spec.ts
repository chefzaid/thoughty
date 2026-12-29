import { BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeValuesService } from './life-values.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';

describe('LifeValuesService', () => {
  let values: ReturnType<typeof repositoryDouble>;
  let metrics: { findOwn: jest.Mock };
  let counters: { counts: jest.Mock; isCounted: jest.Mock; moods: jest.Mock };
  let logFeeds: { sums: jest.Mock; isFed: jest.Mock };
  let service: LifeValuesService;

  beforeEach(() => {
    values = repositoryDouble();
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    counters = { counts: jest.fn().mockResolvedValue(new Map()), isCounted: jest.fn().mockResolvedValue(false), moods: jest.fn().mockResolvedValue(new Map()) };
    logFeeds = { sums: jest.fn().mockResolvedValue(new Map()), isFed: jest.fn().mockResolvedValue(false) };
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    service = new LifeValuesService(values.repository as never, areas as never, metrics as never, counters as never, calendarDouble() as never, logFeeds as never);
  });

  it('lists the area’s values named by their metric’s period, no data left out', async () => {
    values.repository.query.mockResolvedValueOnce([
      { id: 12, frequency: 'month', type: 'rating' }, { id: 14, frequency: 'year', type: 'number' },
      { id: 15, frequency: 'week', type: 'choice' }, { id: 16, frequency: 'quarter', type: 'text' },
    ]).mockResolvedValueOnce([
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
    // The area's metrics, then those its formulas read in other areas, through every formula between
    expect(values.repository.query).toHaveBeenNthCalledWith(1, expect.stringContaining('WITH RECURSIVE reads(id)'), [3, 7]);
    expect(values.repository.query).toHaveBeenNthCalledWith(2, expect.stringContaining('WHERE v.metric_id = ANY($1::int[])'), [[12, 14, 15, 16]]);
    expect(counters.counts).toHaveBeenCalledWith(7, []);
    expect(logFeeds.sums).toHaveBeenCalledWith(7, []);
  });

  it('lists a counter’s counted periods in place of a count typed before they had entries, in the metrics’ order', async () => {
    values.repository.query
      .mockResolvedValueOnce([{ id: 20, frequency: 'month', type: 'counter' }, { id: 12, frequency: 'month', type: 'rating' }])
      .mockResolvedValueOnce([
        { metricId: 20, frequency: 'month', periodStart: '2019-05-01', numberValue: '3.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 20, frequency: 'month', periodStart: '2026-03-01', numberValue: '9.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 12, frequency: 'month', periodStart: '2026-03-01', numberValue: '4.000000', choiceValue: null, textValue: null, notApplicable: false },
      ]);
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

  it('lists a log metric’s fed periods in place of a value typed before, and a value of another area’s metric a formula reads', async () => {
    values.repository.query
      .mockResolvedValueOnce([{ id: 30, frequency: 'year', type: 'log' }, { id: 31, frequency: 'year', type: 'formula' }, { id: 90, frequency: 'year', type: 'number' }])
      .mockResolvedValueOnce([
        { metricId: 30, frequency: 'year', periodStart: '2018-01-01', numberValue: '800.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 30, frequency: 'year', periodStart: '2019-01-01', numberValue: '50.000000', choiceValue: null, textValue: null, notApplicable: false },
        { metricId: 90, frequency: 'year', periodStart: '2019-01-01', numberValue: '7.000000', choiceValue: null, textValue: null, notApplicable: false },
      ]);
    logFeeds.sums.mockResolvedValue(new Map([[30, new Map([['2019-01-01', 1250.5]])]]));

    const { values: listed } = await service.list(7, 3);

    expect(logFeeds.sums).toHaveBeenCalledWith(7, [30]);
    expect(listed.map((value) => [value.metricId, value.period, value.value, value.counted])).toEqual([
      [30, '2018', 800, false],
      [30, '2019', 1250.5, true],
      [90, '2019', 7, false],
    ]);
  });

  it('refuses a value typed in a log metric’s period its log feeds, and takes one in a period it does not', async () => {
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'log', minValue: null, maxValue: null, labels: [], logId: 4, logFieldId: 9 }));
    logFeeds.isFed.mockResolvedValueOnce(true);
    await expectApiError(service.set(7, 12, '2026-03', { value: 2 }), ConflictException, 'LIFE_LOG_FED');
    expect(logFeeds.isFed).toHaveBeenCalledWith(7, expect.objectContaining({ id: 12 }), '2026-03-01');

    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2015-03-01', numberValue: '99.500000', choiceValue: null, textValue: null, notApplicable: false }]);
    await expect(service.set(7, 12, '2015-03', { value: 99.5 })).resolves.toMatchObject({ value: 99.5, counted: false });
  });

  it('refuses a value typed for a formula, which is calculated, and clearing one', async () => {
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'formula', minValue: null, maxValue: null, formula: '{1} * 2' }));
    await expectApiError(service.set(7, 12, '2026-03', { value: 2 }), ConflictException, 'LIFE_FORMULA_CALCULATED');
    await expectApiError(service.clear(7, 12, '2026-03'), ConflictException, 'LIFE_FORMULA_CALCULATED');
    expect(values.repository.delete).not.toHaveBeenCalled();
  });

  it('records a value or not applicable for the period, replacing what it held', async () => {
    const stored = (row: object) => [{ metricId: 12, periodStart: '2026-03-01', numberValue: null, choiceValue: null, textValue: null, notApplicable: false, marker: null, coverage: null, ...row }];
    values.repository.query.mockResolvedValue(stored({ numberValue: '4.000000' }));
    await expect(service.set(7, 12, '2026-03', { value: 4 })).resolves.toEqual({ metricId: 12, period: '2026-03', value: 4, text: null, notApplicable: false, counted: false });
    expect(values.repository.query).toHaveBeenCalledWith(expect.stringContaining('ON CONFLICT (metric_id, period_start)'), [12, '2026-03-01', '4', null, null, false, null, null]);

    values.repository.query.mockResolvedValue(stored({ periodStart: '2026-04-01', notApplicable: true }));
    await expect(service.set(7, 12, '2026-04', { notApplicable: true })).resolves.toMatchObject({ value: null, notApplicable: true });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-04-01', null, null, null, true, null, null]);

    // A marker typed beside the value, or beside not applicable; none beside no value at all
    values.repository.query.mockResolvedValue(stored({ periodStart: '2026-05-01', numberValue: '2.000000', marker: 'breakup' }));
    await expect(service.set(7, 12, '2026-05', { value: 2, marker: 'breakup' })).resolves.toEqual({
      metricId: 12, period: '2026-05', value: 2, text: null, notApplicable: false, marker: 'breakup', counted: false,
    });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-05-01', '2', null, null, false, 'breakup', null]);
    await service.set(7, 12, '2026-06', { notApplicable: true, marker: '' });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-06-01', null, null, null, true, '', null]);
    await expectApiError(service.set(7, 12, '2026-07', { marker: 'moved' }), BadRequestException, 'VALIDATION_FAILED');

    // Partial period coverage (0 < coverage < 1); 1 normalizes to full period (null); refused on notApplicable or alone
    values.repository.query.mockResolvedValue(stored({ periodStart: '2026-08-01', numberValue: '4.000000', coverage: '0.5000' }));
    await expect(service.set(7, 12, '2026-08', { value: 4, coverage: 0.5 })).resolves.toEqual({
      metricId: 12, period: '2026-08', value: 4, text: null, notApplicable: false, coverage: 0.5, counted: false,
    });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-08-01', '4', null, null, false, null, '0.5']);
    values.repository.query.mockResolvedValue(stored({ periodStart: '2026-09-01', numberValue: '4.000000' }));
    await expect(service.set(7, 12, '2026-09', { value: 4, coverage: 1 })).resolves.toEqual({
      metricId: 12, period: '2026-09', value: 4, text: null, notApplicable: false, counted: false,
    });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-09-01', '4', null, null, false, null, null]);
    await expectApiError(service.set(7, 12, '2026-10', { notApplicable: true, coverage: 0.5 }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(service.set(7, 12, '2026-10', { coverage: 0.5 }), BadRequestException, 'VALIDATION_FAILED');
  });

  it('keeps a choice’s option in its own column and a text metric’s words in theirs', async () => {
    const options = [{ value: 1, label: 'Push' }, { value: 3, label: 'Legs' }];
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'choice', frequency: 'week', minValue: null, maxValue: null, labels: options }));
    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2026-03-02', numberValue: null, choiceValue: 3, textValue: null, notApplicable: false }]);
    await expect(service.set(7, 12, '2026-03-02', { value: 3 })).resolves.toMatchObject({ period: '2026-03-02', value: 3 });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-03-02', null, 3, null, false, null, null]);
    await expectApiError(service.set(7, 12, '2026-03-02', { value: 2 }), BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');

    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'text', frequency: 'quarter', minValue: null, maxValue: null, labels: [] }));
    values.repository.query.mockResolvedValue([{ metricId: 12, periodStart: '2026-01-01', numberValue: null, choiceValue: null, textValue: 'New job', notApplicable: false }]);
    await expect(service.set(7, 12, '2026-Q1', { text: 'New job' })).resolves.toMatchObject({ period: '2026-Q1', value: null, text: 'New job' });
    expect(values.repository.query).toHaveBeenLastCalledWith(expect.any(String), [12, '2026-01-01', null, null, 'New job', false, null, null]);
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
