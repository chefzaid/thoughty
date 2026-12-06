import { BadRequestException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeCountersService, NO_COUNTER_SOURCES, resolveCounterSources } from './life-counters';
import { resolveDefinition, valueFits } from './life-metric-definition';
import { LifeMetricsService } from './life-metrics.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';

const counter = { name: 'Friend events', type: 'counter' as const, frequency: 'month' as const };

describe('a counter’s definition', () => {
  it('counts whole entries from zero, with no range, unit or words', () => {
    const definition = resolveDefinition(null, counter);
    expect(definition).toEqual({ type: 'counter', minValue: 0, maxValue: null, unit: null, labels: [] });
    expect(resolveDefinition(null, { ...counter, minValue: 0, maxValue: null })).toEqual(definition);
    expect(valueFits(definition, 3)).toBe(true);
    expect(valueFits(definition, 0)).toBe(true);
    expect(valueFits(definition, 1.5)).toBe(false);
    expect(valueFits(definition, -1)).toBe(false);
    for (const changes of [{ maxValue: 10 }, { minValue: 1 }, { unit: 'times' }, { labels: [{ value: 1, label: 'One' }] }]) {
      expect(() => resolveDefinition(null, { ...counter, ...changes })).toThrow(BadRequestException);
    }
  });
});

describe('resolveCounterSources', () => {
  const runner = (found: number) => ({ query: jest.fn().mockResolvedValue([{ found }]) });

  it('keeps a counter’s tags, people (each once, the writer’s own) and groups', async () => {
    const people = runner(1);
    await expect(resolveCounterSources(people, 7, 'counter', null, { ...counter, counterTags: ['friends'], counterPersonIds: [4, 4], counterGroups: ['Family'] }))
      .resolves.toEqual({ counterTags: ['friends'], counterPersonIds: [4], counterGroups: ['Family'] });
    expect(people.query).toHaveBeenCalledWith(expect.stringContaining('FROM people WHERE user_id = $1'), [7, [4]]);
    await expectApiError(resolveCounterSources(runner(0), 7, 'counter', null, { ...counter, counterPersonIds: [9] }), NotFoundException, 'PERSON_NOT_FOUND');
  });

  it('needs at least one source on a new counter or a change of them, and keeps them on any other change', async () => {
    await expectApiError(resolveCounterSources(runner(0), 7, 'counter', null, counter), BadRequestException, 'LIFE_COUNTER_SOURCE_REQUIRED');
    const current = { counterTags: ['friends'], counterPersonIds: [], counterGroups: [] };
    await expectApiError(resolveCounterSources(runner(0), 7, 'counter', current, { counterTags: [] }), BadRequestException, 'LIFE_COUNTER_SOURCE_REQUIRED');
    await expect(resolveCounterSources(runner(0), 7, 'counter', current, { name: 'Friends seen' })).resolves.toBe(current);
    const none = { counterTags: [], counterPersonIds: [], counterGroups: [] };
    await expect(resolveCounterSources(runner(0), 7, 'counter', none, { helpText: 'Since a person was deleted' })).resolves.toBe(none);
  });

  it('gives any other type none, refusing sources sent with it', async () => {
    await expect(resolveCounterSources(runner(0), 7, 'rating', null, { name: 'Mood', type: 'rating', frequency: 'month', counterTags: [] }))
      .resolves.toBe(NO_COUNTER_SOURCES);
    await expectApiError(resolveCounterSources(runner(0), 7, 'number', null, { counterGroups: ['Family'] }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
  });
});

describe('LifeCountersService', () => {
  it('counts each counter’s matching entries in every period with an entry, by its frequency', async () => {
    const { repository } = repositoryDouble();
    repository.query.mockResolvedValue([
      { metricId: 20, periodStart: '2026-02-01', count: 0 },
      { metricId: 20, periodStart: '2026-03-01', count: 2 },
      { metricId: 21, periodStart: '2026-03-02', count: 1 },
    ]);
    const service = new LifeCountersService(repository as never, calendarDouble({ weekStart: 'sunday' }) as never);

    const counts = await service.counts(7, [20, 21]);

    expect([...counts.get(20)!]).toEqual([['2026-02-01', 0], ['2026-03-01', 2]]);
    expect([...counts.get(21)!]).toEqual([['2026-03-02', 1]]);
    const [sql, parameters] = repository.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("CASE WHEN m.frequency = 'week' THEN ((e.date)::date - ((EXTRACT(ISODOW FROM (e.date)::date)::int - ($3)::int + 7) % 7))");
    expect(sql).toContain('ELSE date_trunc(m.frequency, e.date::timestamp)::date END');
    expect(sql).toContain('e.tags && m.counter_tags');
    expect(sql).toContain('p.id = ANY(m.counter_person_ids)');
    expect(sql).toContain('lower(g.name) = lower(c.name)');
    expect(sql).toContain('e.deleted_at IS NULL AND e.sealed_until IS NULL');
    expect(sql).toContain('NOT ');
    // Weeks start on the writer's day: Sunday, ISO day 7
    expect(parameters).toEqual([7, [20, 21], 7]);

    repository.query.mockClear();
    await expect(service.counts(7, [])).resolves.toEqual(new Map());
    expect(repository.query).not.toHaveBeenCalled();
  });

  it('says whether the writer wrote an entry in a period', async () => {
    const { repository } = repositoryDouble();
    repository.query.mockResolvedValue([{ counted: true }]);
    const service = new LifeCountersService(repository as never, calendarDouble() as never);

    await expect(service.isCounted(7, 'week', '2026-03-02')).resolves.toBe(true);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining("(CASE WHEN $2::text = 'week' THEN"), [7, 'week', '2026-03-02', 1]);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('ELSE date_trunc($2::text, e.date::timestamp)::date END) = $3::date'), expect.any(Array));
  });
});

describe('LifeMetricsService with counters', () => {
  it('adds a counter with its sources, never asked in the check-in', async () => {
    const metrics = repositoryDouble();
    metrics.repository.query.mockResolvedValue([{ found: 1 }]);
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    const service = new LifeMetricsService(metrics.repository as never, areas as never);

    const created = await service.create(7, 3, { ...counter, counterTags: ['friends'], counterPersonIds: [4], checkIn: true });

    expect(created).toMatchObject({ type: 'counter', minValue: 0, maxValue: null, checkIn: false, counterTags: ['friends'], counterPersonIds: [4], counterGroups: [] });
  });

  it('lets a counter’s sources go when it becomes another type', async () => {
    const metrics = repositoryDouble();
    metrics.repository.query.mockResolvedValue([]);
    metrics.queryBuilder.getOne.mockResolvedValue(happinessMetric({
      type: 'counter', minValue: '0', maxValue: null, checkIn: false, counterTags: ['friends'], counterPersonIds: [], counterGroups: [],
    }));
    metrics.repository.findOne.mockResolvedValue(null);
    const service = new LifeMetricsService(metrics.repository as never, { findOwn: jest.fn() } as never);

    const changed = await service.update(7, 12, { type: 'number' });

    expect(changed).toMatchObject({ type: 'number', counterTags: [], counterPersonIds: [], counterGroups: [] });
  });
});

describe('LifeCheckInReflectionsService', () => {
  const reflection = { id: 4, day: '2026-12-06', entryId: 40, entryDate: '2026-12-06', entryTitle: 'December' };

  it('lists a day’s reflections and keeps an entry of the writer’s as one, once', async () => {
    const reflections = repositoryDouble();
    const service = new LifeCheckInReflectionsService(reflections.repository as never);
    reflections.repository.query.mockResolvedValueOnce([reflection]);
    await expect(service.ofDay(7, '2026-12-06')).resolves.toEqual([reflection]);
    expect(reflections.repository.query).toHaveBeenCalledWith(expect.stringContaining('r.day = $2::date'), [7, '2026-12-06']);

    reflections.repository.query.mockResolvedValueOnce([{ id: 40 }]).mockResolvedValueOnce([reflection]);
    reflections.repository.findOne.mockResolvedValue(null);
    await expect(service.create(7, { day: '2026-12-06', entryId: 40 })).resolves.toEqual(reflection);
    expect(reflections.repository.save).toHaveBeenCalledWith({ userId: 7, entryId: 40, day: '2026-12-06' });

    // Kept again on the same day: as it is; on another day: moved there
    reflections.repository.save.mockClear();
    reflections.repository.query.mockResolvedValueOnce([{ id: 40 }]).mockResolvedValueOnce([reflection]);
    reflections.repository.findOne.mockResolvedValue({ id: 4, entryId: 40, day: '2026-12-06' });
    await service.create(7, { day: '2026-12-06', entryId: 40 });
    expect(reflections.repository.save).not.toHaveBeenCalled();
    reflections.repository.query.mockResolvedValueOnce([{ id: 40 }]).mockResolvedValueOnce([reflection]);
    await service.create(7, { day: '2026-12-07', entryId: 40 });
    expect(reflections.repository.save).toHaveBeenCalledWith({ id: 4, entryId: 40, day: '2026-12-07' });
  });

  it('refuses someone else’s entry and a full day, and lets a reflection go', async () => {
    const reflections = repositoryDouble();
    const service = new LifeCheckInReflectionsService(reflections.repository as never);
    reflections.repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.create(7, { day: '2026-12-06', entryId: 9 }), NotFoundException, 'ENTRY_NOT_FOUND');

    reflections.repository.query.mockResolvedValueOnce([{ id: 9 }]);
    reflections.repository.findOne.mockResolvedValue(null);
    reflections.repository.count.mockResolvedValue(20);
    await expectApiError(service.create(7, { day: '2026-12-06', entryId: 9 }), BadRequestException, 'LIFE_REFLECTION_LIMIT_REACHED');

    await expect(service.delete(7, 4)).resolves.toEqual({ success: true });
    expect(reflections.repository.delete).toHaveBeenCalledWith({ id: 4, userId: 7 });
    reflections.repository.delete.mockResolvedValue({ affected: 0 });
    await expectApiError(service.delete(7, 4), NotFoundException, 'LIFE_REFLECTION_NOT_FOUND');
  });
});
