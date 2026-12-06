import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_METRIC_LIMIT } from './dto';
import { LifeMetricsService } from './life-metrics.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';

describe('LifeMetricsService: scale presets, dates and succession', () => {
  const quality = { id: 2, userId: 7, name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] };
  let metrics: ReturnType<typeof repositoryDouble>;
  let service: LifeMetricsService;
  let valueCount: number;

  beforeEach(() => {
    metrics = repositoryDouble();
    valueCount = 0;
    metrics.repository.query.mockImplementation(async (sql: string) => {
      if (sql.includes('GROUP BY metric_id')) return valueCount ? [{ metricId: 12, count: valueCount }] : [];
      if (sql.includes('FROM life_metric_inputs')) return [];
      return [{ outside: 0 }];
    });
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()), describe: jest.fn().mockResolvedValue({ area: { id: 3 }, subAreas: [] }) };
    service = new LifeMetricsService(metrics.repository as never, areas as never);
  });

  it('gives a rating its preset’s scale and words over any sent, only from the writer’s presets and only for a rating', async () => {
    metrics.repository.findOne.mockResolvedValueOnce(quality);
    const created = await service.create(7, 3, { name: 'Mood', type: 'rating', frequency: 'month', scaleId: 2, maxValue: 10, labels: [] });
    expect(created).toMatchObject({ scaleId: 2, minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] });
    expect(metrics.repository.findOne).toHaveBeenCalledWith({ where: { id: 2, userId: 7 } });

    metrics.repository.findOne.mockResolvedValueOnce(null);
    await expectApiError(service.create(7, 3, { name: 'Mood', type: 'rating', frequency: 'month', scaleId: 9 }), NotFoundException, 'LIFE_SCALE_NOT_FOUND');
    await expectApiError(service.create(7, 3, { name: 'Weight', type: 'number', frequency: 'month', scaleId: 2 }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('keeps a metric’s preset until it lets it go or changes type, keeping its words as its own', async () => {
    const linked = () => happinessMetric({ scaleId: 2, labels: quality.labels });
    metrics.queryBuilder.getOne.mockImplementation(async () => linked());
    metrics.repository.findOne.mockImplementation(async ({ where }: { where: Record<string, unknown> }) => ('replacesMetricId' in where ? null : quality));

    await expect(service.update(7, 12, { name: 'Joy' })).resolves.toMatchObject({ scaleId: 2, labels: quality.labels, replacedByMetricId: null });
    await expect(service.update(7, 12, { scaleId: null })).resolves.toMatchObject({ scaleId: null, labels: quality.labels });
    await expect(service.update(7, 12, { type: 'number', minValue: null, maxValue: null, labels: [] })).resolves.toMatchObject({ scaleId: null, type: 'number' });
  });

  it('tracks a metric between dates, typed or from a life era, and answers them', async () => {
    const created = await service.create(7, 3, { name: 'Commute', type: 'number', frequency: 'month', startsOn: '2019-03-01', endsOn: '2021-08-31' });
    expect(created).toMatchObject({ startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: null });

    metrics.repository.findOne.mockResolvedValueOnce({ id: 4, userId: 7, startDate: '2015-09-01', endDate: null });
    await expect(service.create(7, 3, { name: 'Lectures', type: 'number', frequency: 'month', eraId: 4 }))
      .resolves.toMatchObject({ startsOn: '2015-09-01', endsOn: null, eraId: 4 });
    await expectApiError(service.create(7, 3, { name: 'Back', type: 'number', frequency: 'month', startsOn: '2026-02-01', endsOn: '2026-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
  });

  it('redefines a metric as a successor in its place, archiving the old one with an end the day before', async () => {
    metrics.queryBuilder.getOne.mockImplementation(async () => happinessMetric({ position: 4, subAreaId: 6, maxValue: '10.000000' }));
    valueCount = 30;

    const { predecessor, successor } = await service.succeed(7, 12, { name: 'Happiness', type: 'rating', frequency: 'week', startsOn: '2026-03-02' });

    expect(predecessor).toMatchObject({ id: 12, archived: true, endsOn: '2026-03-01', maxValue: 10, valueCount: 30, replacedByMetricId: successor.id });
    expect(successor).toMatchObject({ name: 'Happiness', frequency: 'week', maxValue: 5, startsOn: '2026-03-02', endsOn: null, replacesMetricId: 12, position: 4, subAreaId: 6, valueCount: 0 });
    expect(metrics.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_metrics', 3]);
    // The old one is archived before the new one is written, so the name is free
    const saved = metrics.repository.save.mock.calls.map(([row]) => (row as { archivedAt: Date | null }).archivedAt);
    expect(saved[0]).toBeInstanceOf(Date);
    expect(saved[1]).toBeNull();
  });

  it('keeps an earlier end, and refuses a successor before the metric’s start, for an archived or succeeded metric, or past the limit', async () => {
    metrics.queryBuilder.getOne.mockImplementation(async () => happinessMetric({ startsOn: '2020-01-01', endsOn: '2024-12-31' }));
    await expect(service.succeed(7, 12, { name: 'Happiness', type: 'rating', frequency: 'month', startsOn: '2026-01-01' }))
      .resolves.toMatchObject({ predecessor: { endsOn: '2024-12-31' } });
    await expectApiError(service.succeed(7, 12, { name: 'H', type: 'rating', frequency: 'month', startsOn: '2020-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');

    metrics.repository.count.mockResolvedValueOnce(1);
    await expectApiError(service.succeed(7, 12, { name: 'H', type: 'rating', frequency: 'month', startsOn: '2026-01-01' }), ConflictException, 'LIFE_METRIC_SUCCEEDED');
    metrics.repository.count.mockResolvedValueOnce(0).mockResolvedValueOnce(LIFE_METRIC_LIMIT);
    await expectApiError(service.succeed(7, 12, { name: 'H', type: 'rating', frequency: 'month', startsOn: '2026-01-01' }), BadRequestException, 'LIFE_METRIC_LIMIT_REACHED');

    metrics.queryBuilder.getOne.mockImplementation(async () => happinessMetric({ archivedAt: new Date() }));
    await expectApiError(service.succeed(7, 12, { name: 'H', type: 'rating', frequency: 'month', startsOn: '2026-01-01' }), ConflictException, 'LIFE_METRIC_ARCHIVED');
  });

  it('names each metric’s successor in its area', async () => {
    metrics.repository.find.mockResolvedValue([happinessMetric({ archivedAt: new Date() }), happinessMetric({ id: 13, replacesMetricId: 12 })]);
    const detail = await service.describeArea(7, 3);
    expect(detail.metrics.map((metric) => [metric.id, metric.replacesMetricId, metric.replacedByMetricId])).toEqual([[12, null, 13], [13, 12, null]]);
  });
});
