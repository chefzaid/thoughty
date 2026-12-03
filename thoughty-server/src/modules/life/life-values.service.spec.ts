import { BadRequestException, ConflictException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeValuesService } from './life-values.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';

describe('LifeValuesService', () => {
  let values: ReturnType<typeof repositoryDouble>;
  let metrics: { findOwn: jest.Mock };
  let service: LifeValuesService;

  beforeEach(() => {
    values = repositoryDouble();
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    service = new LifeValuesService(values.repository as never, areas as never, metrics as never);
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
        { metricId: 12, period: '2026-03', value: 0, text: null, notApplicable: false },
        { metricId: 14, period: '2025', value: null, text: null, notApplicable: true },
        { metricId: 15, period: '2026-03-02', value: 2, text: null, notApplicable: false },
        { metricId: 16, period: '2026-Q2', value: null, text: 'Moved', notApplicable: false },
      ],
    });
    expect(values.repository.query).toHaveBeenCalledWith(expect.stringContaining('WHERE m.area_id = $1'), [3]);
  });

  it('records a value or not applicable for the period, replacing what it held', async () => {
    const stored = (row: object) => [{ metricId: 12, periodStart: '2026-03-01', numberValue: null, choiceValue: null, textValue: null, notApplicable: false, ...row }];
    values.repository.query.mockResolvedValue(stored({ numberValue: '4.000000' }));
    await expect(service.set(7, 12, '2026-03', { value: 4 })).resolves.toEqual({ metricId: 12, period: '2026-03', value: 4, text: null, notApplicable: false });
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
