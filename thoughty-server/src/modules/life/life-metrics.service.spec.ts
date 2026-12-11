import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_METRIC_LIMIT, LIFE_SUB_AREA_LIMIT } from './dto';
import { LifeMetricsService } from './life-metrics.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';

describe('LifeMetricsService', () => {
  let metrics: ReturnType<typeof repositoryDouble>;
  let areas: { findOwn: jest.Mock; describe: jest.Mock };
  let service: LifeMetricsService;
  /** What the raw queries answer: the value counts, then how many values a new range leaves out. */
  let valueCount: number;
  let outside: number;

  beforeEach(() => {
    metrics = repositoryDouble();
    areas = {
      findOwn: jest.fn().mockResolvedValue(healthArea()),
      describe: jest.fn().mockResolvedValue({ area: { id: 3 }, subAreas: [] }),
    };
    valueCount = 0;
    outside = 0;
    metrics.repository.query.mockImplementation(async (sql: string) => {
      if (sql.includes('GROUP BY metric_id')) return valueCount ? [{ metricId: 12, count: valueCount }] : [];
      if (sql.includes('FROM life_metric_inputs')) return [];
      return [{ outside }];
    });
    service = new LifeMetricsService(metrics.repository as never, areas as never);
  });

  it('describes an area with every metric in order, each with how many periods hold a value', async () => {
    metrics.repository.find.mockResolvedValue([happinessMetric(), happinessMetric({ id: 13, name: 'Old', archivedAt: new Date() })]);
    valueCount = 4;

    const detail = await service.describeArea(7, 3);

    expect(detail.limits).toEqual({ subAreas: LIFE_SUB_AREA_LIMIT, metrics: LIFE_METRIC_LIMIT });
    expect(detail.metrics.map((metric) => [metric.id, metric.archived, metric.valueCount, metric.minValue, metric.maxValue]))
      .toEqual([[12, false, 4, 1, 5], [13, true, 0, 1, 5]]);
  });

  it('adds a rating on 1 to 5 by default, last in the area, under the area’s lock, up to the limit', async () => {
    const created = await service.create(7, 3, { name: 'Happiness', type: 'rating', frequency: 'month' });

    expect(created).toMatchObject({ type: 'rating', minValue: 1, maxValue: 5, direction: 'higher', position: 2, valueCount: 0, archived: false });
    expect(metrics.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_metrics', 3]);
    metrics.repository.count.mockResolvedValue(LIFE_METRIC_LIMIT);
    await expectApiError(service.create(7, 3, { name: 'More', type: 'number', frequency: 'year' }), BadRequestException, 'LIFE_METRIC_LIMIT_REACHED');
  });

  it('puts a metric only in a sub-area of its own area', async () => {
    metrics.repository.count.mockResolvedValueOnce(1);
    await expect(service.create(7, 3, { name: 'Sleep', type: 'number', frequency: 'year', subAreaId: 5 })).resolves.toMatchObject({ subAreaId: 5 });
    expect(metrics.repository.count).toHaveBeenCalledWith({ where: { id: 5, areaId: 3 } });

    metrics.repository.count.mockResolvedValueOnce(0);
    await expectApiError(service.create(7, 3, { name: 'Sleep', type: 'number', frequency: 'year', subAreaId: 9 }), NotFoundException, 'LIFE_SUB_AREA_NOT_FOUND');
  });

  it('keeps a target, a habit and planned days where the metric takes them, and lets them go when it changes (slice 12)', async () => {
    await expect(service.create(7, 3, { name: 'Happiness', type: 'rating', frequency: 'month', target: 4 })).resolves.toMatchObject({ target: 4, habit: false, plannedDays: [] });
    await expect(service.create(7, 3, { name: 'Stretched', type: 'boolean', frequency: 'day', habit: true, plannedDays: [7, 1] }))
      .resolves.toMatchObject({ habit: true, plannedDays: [1, 7] });
    await expectApiError(service.create(7, 3, { name: 'Mood', type: 'choice', frequency: 'month', labels: [{ value: 1, label: 'A' }, { value: 2, label: 'B' }], target: 1 }),
      BadRequestException, 'LIFE_METRIC_TARGET_INVALID');
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ target: '4.000000' }));
    await expect(service.update(7, 12, { direction: 'neutral' })).resolves.toMatchObject({ target: null });
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ target: '4.000000' }));
    await expectApiError(service.update(7, 12, { maxValue: 3 }), BadRequestException, 'LIFE_METRIC_TARGET_INVALID');
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric());
    await expect(service.succeed(7, 12, { name: 'Happiness', type: 'rating', frequency: 'month', startsOn: '2026-01-01', target: 3 }))
      .resolves.toMatchObject({ successor: { target: 3 } });
  });

  it('answers another writer’s metric as not found', async () => {
    metrics.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.update(8, 12, { name: 'Joy' }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');
    expect(metrics.queryBuilder.where).toHaveBeenCalledWith('metric.id = :id AND area.user_id = :userId', { id: 12, userId: 8 });
  });

  it('changes anything of a metric without values, its type and frequency included', async () => {
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric());

    const changed = await service.update(7, 12, { type: 'number', frequency: 'year', unit: 'h', name: 'Sleep', helpText: 'Hours', direction: 'neutral', subAreaId: null });

    expect(changed).toMatchObject({ type: 'number', frequency: 'year', unit: 'h', minValue: null, maxValue: null, name: 'Sleep', helpText: 'Hours', direction: 'neutral' });
  });

  it('keeps the type and frequency of a metric with values, and a range holding every value', async () => {
    valueCount = 3;
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric());
    await expectApiError(service.update(7, 12, { type: 'number' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');
    await expectApiError(service.update(7, 12, { frequency: 'year' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');

    outside = 2;
    await expectApiError(service.update(7, 12, { maxValue: 3 }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    expect(metrics.repository.query).toHaveBeenLastCalledWith(expect.stringContaining('number_value > $3::numeric'), [12, 1, 3, [], 1]);

    outside = 0;
    await expect(service.update(7, 12, { maxValue: 10, labels: [{ value: 10, label: 'Best' }], archived: true }))
      .resolves.toMatchObject({ maxValue: 10, labels: [{ value: 10, label: 'Best' }], archived: true, valueCount: 3 });
  });

  it('keeps a duration’s unit of time once it has values, and refuses options that leave out a recorded choice', async () => {
    valueCount = 2;
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ type: 'duration', minValue: null, maxValue: null, unit: 'hours' }));
    await expectApiError(service.update(7, 12, { unit: 'minutes' }), ConflictException, 'LIFE_METRIC_HAS_VALUES');

    const options = [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }, { value: 3, label: 'Legs' }];
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ type: 'choice', minValue: null, maxValue: null, labels: options }));
    outside = 1;
    await expectApiError(service.update(7, 12, { labels: options.slice(0, 2) }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    expect(metrics.repository.query).toHaveBeenLastCalledWith(expect.stringContaining('NOT choice_value = ANY($4::int[])'), [12, null, null, [1, 2], null]);
    outside = 0;
    await expect(service.update(7, 12, { labels: [{ value: 1, label: 'Push day' }, ...options.slice(1)] }))
      .resolves.toMatchObject({ type: 'choice', labels: [{ value: 1, label: 'Push day' }, { value: 2, label: 'Pull' }, { value: 3, label: 'Legs' }] });
  });

  it('reorders every metric of the area and deletes one with its values', async () => {
    metrics.repository.find.mockResolvedValueOnce([{ id: 12 }, { id: 13 }]);
    await service.reorder(7, 3, [13, 12]);
    expect(metrics.manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_metrics AS item'), [[13, 12]]);
    metrics.repository.find.mockResolvedValueOnce([{ id: 12 }]);
    await expectApiError(service.reorder(7, 3, [13]), BadRequestException, 'LIFE_ORDER_INVALID');

    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric());
    await expect(service.delete(7, 12)).resolves.toEqual({ success: true });
    expect(metrics.repository.delete).toHaveBeenCalledWith({ id: 12 });
  });

  it('adds a formula with the metrics it reads, checked under the area’s lock, never asked in the check-in', async () => {
    metrics.manager.query.mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT m.id, m.type, m.frequency')) return [{ id: 1, type: 'number', frequency: 'month' }, { id: 2, type: 'number', frequency: 'month' }];
      return [{ next: 2 }];
    });

    const created = await service.create(7, 3, { name: 'Savings rate', type: 'formula', frequency: 'month', unit: '%', formula: 'ratio({2}, {1}) * 100', checkIn: true });

    expect(created).toMatchObject({ type: 'formula', unit: '%', minValue: null, maxValue: null, formula: 'ratio({2}, {1}) * 100', checkIn: false });
    expect(metrics.manager.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO life_metric_inputs'), [3, [2, 1]]);
    await expectApiError(service.create(7, 3, { name: 'Odd', type: 'formula', frequency: 'month', formula: '{1} +' }), BadRequestException, 'LIFE_FORMULA_INVALID');
    await expectApiError(service.create(7, 3, { name: 'Odd', type: 'formula', frequency: 'month', minValue: 0 }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiError(service.create(7, 3, { name: 'Odd', type: 'number', frequency: 'month', formula: '{1}' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('changes a formula under the area’s lock, and lets its inputs go when it becomes another type', async () => {
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ type: 'formula', minValue: null, maxValue: null, formula: '{1} * 2', checkIn: false }));
    metrics.manager.query.mockImplementation(async (sql: string) => (sql.includes('SELECT m.id, m.type, m.frequency') ? [{ id: 1, type: 'number', frequency: 'month' }] : []));

    await expect(service.update(7, 12, { name: 'Double' })).resolves.toMatchObject({ name: 'Double', formula: '{1} * 2' });
    expect(metrics.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_metrics', 3]);
    await expect(service.update(7, 12, { formula: '{1} + 1' })).resolves.toMatchObject({ formula: '{1} + 1' });
    expect(metrics.manager.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO life_metric_inputs'), [12, [1]]);

    metrics.manager.query.mockClear();
    await expect(service.update(7, 12, { type: 'number' })).resolves.toMatchObject({ type: 'number', formula: null });
    expect(metrics.manager.query).toHaveBeenCalledWith('DELETE FROM life_metric_inputs WHERE metric_id = $1', [12]);
  });

  it('keeps the type and frequency of a metric a formula reads, and refuses to delete it', async () => {
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric());
    metrics.repository.query.mockImplementation(async (sql: string) => (sql.includes('FROM life_metric_inputs') ? [{ name: 'Joy index' }] : []));

    await expectApiError(service.update(7, 12, { frequency: 'year' }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expectApiError(service.update(7, 12, { type: 'number' }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expect(service.update(7, 12, { name: 'Joy' })).resolves.toMatchObject({ name: 'Joy' });
    await expectApiError(service.delete(7, 12), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    expect(metrics.repository.delete).not.toHaveBeenCalled();
  });

  it('keeps the roll-up of a metric a formula reads while it would go, and changes it freely otherwise', async () => {
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ frequency: 'day', rollup: 'average' }));
    metrics.repository.query.mockImplementation(async (sql: string) => (sql.includes('FROM life_metric_inputs') ? [{ name: 'Joy index' }] : []));

    await expectApiError(service.update(7, 12, { rollup: null }), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    await expect(service.update(7, 12, { rollup: 'max' })).resolves.toMatchObject({ rollup: 'max' });
    await expectApiError(service.create(7, 3, { name: 'Mood', type: 'rating', frequency: 'year', rollup: 'max' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });

  it('adds a log metric with what it reads, never asked in the check-in', async () => {
    metrics.repository.query.mockImplementation(async (sql: string) => (sql.includes('FROM life_logs') ? [{ id: 4 }] : [{ type: 'money' }]));

    const created = await service.create(7, 3, { name: 'Travels', type: 'log', frequency: 'year', logId: 4, logFieldId: 9, checkIn: true });

    expect(created).toMatchObject({ type: 'log', logId: 4, logFieldId: 9, rollup: null, checkIn: false });
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({ type: 'log', minValue: null, maxValue: null, logId: 4, logFieldId: 9, checkIn: false }));
    await expect(service.update(7, 12, { name: 'Trips' })).resolves.toMatchObject({ name: 'Trips', logId: 4, logFieldId: 9 });
  });

  it('lists every metric of the writer’s areas, with value counts and successors', async () => {
    const builder = metrics.queryBuilder as Record<string, jest.Mock>;
    builder.orderBy = jest.fn().mockReturnThis();
    builder.addOrderBy = jest.fn().mockReturnThis();
    builder.getMany = jest.fn().mockResolvedValue([happinessMetric(), happinessMetric({ id: 13, areaId: 5, replacesMetricId: 12 })]);
    metrics.repository.query.mockResolvedValue([{ metricId: 12, count: 4 }]);

    await expect(service.listAll(7)).resolves.toEqual([
      expect.objectContaining({ id: 12, areaId: 3, valueCount: 4, replacedByMetricId: 13 }),
      expect.objectContaining({ id: 13, areaId: 5, valueCount: 0, replacedByMetricId: null }),
    ]);
  });

  it('turns a name another metric of the area has into a conflict', async () => {
    metrics.repository.save.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));
    await expectApiError(service.create(7, 3, { name: 'happiness', type: 'rating', frequency: 'month' }), ConflictException, 'LIFE_METRIC_NAME_TAKEN');
  });
});
