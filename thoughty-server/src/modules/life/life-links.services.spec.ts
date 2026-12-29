import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { dueOn, periodAround, periodTracked, trackedRange } from './life-check-in-due';
import { LifeCheckInService } from './life-check-in.service';
import { LifeEntryLinksService } from './life-entry-links.service';
import { happinessMetric, healthArea, repositoryDouble } from './life.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';

const linkRow = (changes: object = {}) => ({
  id: 31, entryId: 120, entryDate: '2026-03-04', entryTitle: 'A long walk', metricId: 12, metricName: 'Happiness', frequency: 'month',
  periodStart: '2026-03-01', logItemId: null, logItemTitle: null, logId: null, logName: null, areaId: 3, areaName: 'Health', areaIcon: '🏃', ...changes,
});

describe('life check-in periods', () => {
  it('finds the period holding a day, weeks from Monday to Sunday', () => {
    expect(periodAround('day', '2026-12-05', 'monday')).toEqual({ start: '2026-12-05', last: '2026-12-05' });
    expect(periodAround('week', '2026-12-05', 'monday')).toEqual({ start: '2026-11-30', last: '2026-12-06' });
    expect(periodAround('week', '2026-11-30', 'monday')).toEqual({ start: '2026-11-30', last: '2026-12-06' });
    expect(periodAround('month', '2024-02-10', 'monday')).toEqual({ start: '2024-02-01', last: '2024-02-29' });
    expect(periodAround('quarter', '2026-11-05', 'monday')).toEqual({ start: '2026-10-01', last: '2026-12-31' });
    expect(periodAround('year', '2026-11-05', 'monday')).toEqual({ start: '2026-01-01', last: '2026-12-31' });
  });

  it('starts weeks on the writer’s week start', () => {
    expect(periodAround('week', '2026-12-05', 'sunday')).toEqual({ start: '2026-11-29', last: '2026-12-05' });
    expect(periodAround('week', '2026-12-06', 'sunday')).toEqual({ start: '2026-12-06', last: '2026-12-12' });
    expect(periodAround('week', '2026-12-05', 'saturday')).toEqual({ start: '2026-12-05', last: '2026-12-11' });
  });

  it('tracks a period any of whose days falls within the area’s and the metric’s dates', () => {
    const range = trackedRange({ start: '2020-01-01', end: null }, { start: '2021-06-15', end: '2026-03-10' });
    expect(range).toEqual({ start: '2021-06-15', end: '2026-03-10' });
    expect(periodTracked({ start: '2026-03-01', last: '2026-03-31' }, range)).toBe(true);
    expect(periodTracked({ start: '2026-04-01', last: '2026-04-30' }, range)).toBe(false);
    expect(periodTracked({ start: '2021-01-01', last: '2021-03-31' }, range)).toBe(false);
  });

  it('is due on the last day of a tracked period still without its value', () => {
    const always = { start: null, end: null };
    const metrics = [
      { id: 1, frequency: 'day' as const, area: always, own: always },
      { id: 2, frequency: 'month' as const, area: always, own: always },
      { id: 3, frequency: 'month' as const, area: always, own: { start: null, end: '2025-12-31' } },
      { id: 4, frequency: 'week' as const, area: always, own: always },
    ];
    expect(dueOn('2026-03-31', metrics, new Set(), 'monday').map((metric) => metric.id)).toEqual([1, 2]);
    expect(dueOn('2026-03-31', metrics, new Set(['2:2026-03-01']), 'monday').map((metric) => metric.id)).toEqual([1]);
    expect(dueOn('2026-03-29', metrics, new Set(['1:2026-03-29']), 'monday').map((metric) => metric.id)).toEqual([4]);
    // Weeks from Sunday end on Saturday
    expect(dueOn('2026-03-29', metrics, new Set(['1:2026-03-29']), 'sunday').map((metric) => metric.id)).toEqual([]);
    expect(dueOn('2026-03-28', metrics, new Set(['1:2026-03-28']), 'sunday').map((metric) => metric.id)).toEqual([4]);
  });
});

describe('LifeEntryLinksService', () => {
  let links: ReturnType<typeof repositoryDouble>;
  let areas: { findOwn: jest.Mock };
  let metrics: { findOwn: jest.Mock };
  let items: { findOwn: jest.Mock };
  let logs: { findOwn: jest.Mock };
  let service: LifeEntryLinksService;

  beforeEach(() => {
    links = repositoryDouble();
    areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    items = { findOwn: jest.fn().mockResolvedValue({ id: 120, logId: 4 }) };
    logs = { findOwn: jest.fn().mockResolvedValue({ id: 4, archivedAt: null }) };
    service = new LifeEntryLinksService(links.repository as never, areas as never, metrics as never, items as never, logs as never, calendarDouble() as never);
  });

  it('lists the writer’s links named by their metric’s period, and the check-in’s only from a day', async () => {
    links.repository.query.mockResolvedValue([linkRow(), linkRow({ id: 32, frequency: 'week', periodStart: '2026-03-02' })]);
    const listed = await service.list(7);
    expect(listed.links.map((link) => link.period)).toEqual(['2026-03', '2026-03-02']);
    expect(listed.links[0]).toEqual({ ...linkRow(), period: '2026-03', periodStart: undefined } as never);
    expect(links.repository.query).toHaveBeenLastCalledWith(expect.stringContaining('e.deleted_at IS NULL'), [7]);

    await service.linksOf(7, { metricIds: [12], since: '2025-01-01' });
    expect(links.repository.query).toHaveBeenLastCalledWith(expect.stringContaining('l.period_start >= $3::date'), [7, [12], '2025-01-01']);
    links.repository.query.mockClear();
    await expect(service.linksOf(7, { metricIds: [], since: '2025-01-01' })).resolves.toEqual([]);
    expect(links.repository.query).not.toHaveBeenCalled();
  });

  it('links one of the writer’s entries once, under the limits, and refuses an archived metric or someone else’s entry', async () => {
    links.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([linkRow()]);
    links.manager.query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ forTarget: 0, forEntry: 0 }]);
    links.repository.findOne.mockResolvedValue(null);
    await expect(service.link(7, 12, { period: '2026-03', entryId: 120 })).resolves.toMatchObject({ id: 31, period: '2026-03' });
    expect(links.repository.save).toHaveBeenCalledWith({ entryId: 120, metricId: 12, periodStart: '2026-03-01', logItemId: null, areaId: null, frequency: null });

    // Linked already: kept as it is
    links.repository.save.mockClear();
    links.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([linkRow()]);
    links.repository.findOne.mockResolvedValue({ id: 31 });
    await service.link(7, 12, { period: '2026-03', entryId: 120 });
    expect(links.repository.save).not.toHaveBeenCalled();

    links.repository.findOne.mockResolvedValue(null);
    links.repository.query.mockResolvedValueOnce([{ id: 120 }]);
    links.manager.query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ forTarget: 20, forEntry: 1 }]);
    await expectApiError(service.link(7, 12, { period: '2026-03', entryId: 120 }), BadRequestException, 'LIFE_ENTRY_LINK_LIMIT_REACHED');

    links.repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.link(7, 12, { period: '2026-03', entryId: 9 }), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(service.link(7, 12, { period: '2026', entryId: 9 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    metrics.findOwn.mockResolvedValue(happinessMetric({ archivedAt: new Date() }));
    await expectApiError(service.link(7, 12, { period: '2026-03', entryId: 120 }), ConflictException, 'LIFE_METRIC_ARCHIVED');
  });

  it('links an entry to one of the writer’s log items once, and refuses an item of an archived log', async () => {
    const itemRow = linkRow({ id: 40, metricId: null, metricName: null, frequency: null, periodStart: null, logItemId: 120, logItemTitle: 'Lisbon', logId: 4, logName: 'Trips' });
    links.repository.query.mockResolvedValueOnce([{ id: 9 }]).mockResolvedValueOnce([itemRow]);
    links.manager.query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ forTarget: 1, forEntry: 0 }]);
    links.repository.findOne.mockResolvedValue(null);
    links.repository.save.mockResolvedValueOnce({ id: 40, createdAt: new Date(), updatedAt: new Date() });
    await expect(service.linkItem(7, 120, 9)).resolves.toMatchObject({ id: 40, period: null, logItemId: 120, logItemTitle: 'Lisbon', logName: 'Trips' });
    expect(items.findOwn).toHaveBeenCalledWith(7, 120);
    expect(links.repository.findOne).toHaveBeenCalledWith({ where: { logItemId: 120, entryId: 9 } });
    expect(links.repository.save).toHaveBeenCalledWith({ entryId: 9, metricId: null, periodStart: null, logItemId: 120, areaId: null, frequency: null });

    logs.findOwn.mockResolvedValue({ id: 4, archivedAt: new Date() });
    await expectApiError(service.linkItem(7, 120, 9), ConflictException, 'LIFE_LOG_ARCHIVED');
  });

  it('links an entry directly to a period of one of the writer’s areas without tying it to one metric', async () => {
    const areaRow = linkRow({ id: 45, metricId: null, metricName: null, frequency: 'month', periodStart: '2026-03-01' });
    links.repository.query.mockResolvedValueOnce([{ id: 120 }]).mockResolvedValueOnce([areaRow]);
    links.manager.query.mockResolvedValueOnce(undefined).mockResolvedValueOnce([{ forTarget: 0, forEntry: 0 }]);
    links.repository.findOne.mockResolvedValue(null);
    links.repository.save.mockResolvedValueOnce({ id: 45, createdAt: new Date(), updatedAt: new Date() });
    await expect(service.linkArea(7, 3, { frequency: 'month', period: '2026-03', entryId: 120 }))
      .resolves.toMatchObject({ id: 45, metricId: null, metricName: null, frequency: 'month', period: '2026-03', areaId: 3 });
    expect(areas.findOwn).toHaveBeenCalledWith(7, 3);
    expect(links.repository.findOne).toHaveBeenCalledWith({ where: { areaId: 3, frequency: 'month', periodStart: '2026-03-01', entryId: 120 } });
    expect(links.repository.save).toHaveBeenCalledWith({ entryId: 120, metricId: null, periodStart: '2026-03-01', logItemId: null, areaId: 3, frequency: 'month' });
    await expectApiError(service.linkArea(7, 3, { frequency: 'month', period: '2026', entryId: 120 }), BadRequestException, 'LIFE_PERIOD_INVALID');
  });

  it('takes a link of the writer’s away, and says when there is none', async () => {
    links.repository.query.mockResolvedValueOnce([{ id: 31 }]);
    await expect(service.unlink(7, 31)).resolves.toEqual({ success: true });
    expect(links.repository.query).toHaveBeenCalledWith(expect.stringContaining('a.user_id = $2'), [31, 7]);
    links.repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.unlink(7, 31), NotFoundException, 'LIFE_ENTRY_LINK_NOT_FOUND');
  });
});

describe('LifeAreaEntriesService', () => {
  it('reads nothing without a diary or tags, and otherwise the latest entries with an excerpt and whether more match', async () => {
    const { repository } = repositoryDouble();
    const areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    const service = new LifeAreaEntriesService(repository as never, areas as never);
    await expect(service.list(7, 3)).resolves.toEqual({ entries: [], hasMore: false });
    expect(repository.query).not.toHaveBeenCalled();

    areas.findOwn.mockResolvedValue(healthArea({ diaryId: 4, tags: ['sport'] }));
    const row = (id: number) => ({ id, date: '2026-03-04', title: null, content: '**Ran** to the lighthouse', tags: ['sport'], diaryId: 4 });
    repository.query.mockResolvedValue([row(1), row(2)]);
    await expect(service.list(7, 3, 1)).resolves.toEqual({
      entries: [{ id: 1, date: '2026-03-04', title: null, excerpt: 'Ran to the lighthouse', tags: ['sport'], diaryId: 4 }],
      hasMore: true,
    });
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('e.tags && $3::text[]'), [7, 4, ['sport'], 2]);
  });

  it('lists the writer’s entries written during a log item’s days, empty when undated and 404 for another writer', async () => {
    const { repository } = repositoryDouble();
    const service = new LifeAreaEntriesService(repository as never, {} as never);
    repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.listForLogItem(7, 99), NotFoundException, 'LIFE_LOG_ITEM_NOT_FOUND');

    repository.query.mockResolvedValueOnce([{ occurredOn: null, endedOn: null }]);
    await expect(service.listForLogItem(7, 10)).resolves.toEqual({ entries: [], hasMore: false });

    const row = (id: number, date: string) => ({ id, date, title: 'Sunset', content: '**Warm** evening', tags: [], diaryId: 1 });
    repository.query
      .mockResolvedValueOnce([{ occurredOn: '2026-05-01', endedOn: '2026-05-04' }])
      .mockResolvedValueOnce([row(1, '2026-05-03'), row(2, '2026-05-01')]);
    await expect(service.listForLogItem(7, 10, 1)).resolves.toEqual({
      entries: [{ id: 1, date: '2026-05-03', title: 'Sunset', excerpt: 'Warm evening', tags: [], diaryId: 1 }],
      hasMore: true,
    });
    expect(repository.query).toHaveBeenLastCalledWith(
      expect.stringContaining('e.date BETWEEN $2::date AND $3::date'),
      [7, '2026-05-01', '2026-05-04', 2],
    );
  });
});

describe('LifeCheckInService', () => {
  it('describes the tracked areas’ metrics the check-in asks for, in the areas’ order, with their recent values and notes', async () => {
    const { repository } = repositoryDouble();
    const areaList = [{ id: 3, archived: false }, { id: 4, archived: true }, { id: 5, archived: false }];
    const areas = { list: jest.fn().mockResolvedValue({ areas: areaList }) };
    const metrics = { valueCounts: jest.fn().mockResolvedValue(new Map([[12, 2]])) };
    const values = { listSince: jest.fn().mockResolvedValue([{ metricId: 12 }]) };
    const links = { linksOf: jest.fn().mockResolvedValue([]) };
    const reflections = { ofDay: jest.fn().mockResolvedValue([]) };
    repository.find.mockResolvedValue([happinessMetric({ id: 13, areaId: 5 }), happinessMetric()]);
    const service = new LifeCheckInService(repository as never, areas as never, metrics as never, values as never, links as never, reflections as never, calendarDouble() as never);

    const described = await service.describe(7, '2026-12-05');
    expect(described.areas).toEqual([areaList[0], areaList[2]]);
    expect(described.metrics.map((metric) => [metric.id, metric.valueCount, metric.checkIn])).toEqual([[12, 2, true], [13, 0, true]]);
    expect(values.listSince).toHaveBeenCalledWith([12, 13], '2025-01-01');
    expect(links.linksOf).toHaveBeenCalledWith(7, { metricIds: [12, 13], since: '2025-01-01' });
  });

  it('counts the values due on a day, reading only the periods that day ends', async () => {
    const { repository } = repositoryDouble();
    const calendar = calendarDouble();
    const service = new LifeCheckInService(repository as never, {} as never, {} as never, {} as never, {} as never, {} as never, calendar as never);
    await expect(service.dueCount(7, '2026-03-31')).resolves.toBe(0);

    const row = (id: number, frequency: string) => ({ id, frequency, startsOn: null, endsOn: null, areaStartsOn: null, areaEndsOn: null });
    repository.query.mockResolvedValueOnce([row(1, 'day'), row(2, 'month'), row(3, 'year')]).mockResolvedValueOnce([{ metricId: 1, periodStart: '2026-03-31' }]);
    await expect(service.dueCount(7, '2026-03-31')).resolves.toBe(1);
    expect(repository.query).toHaveBeenLastCalledWith(expect.any(String), [[1, 2, 3], ['2026-03-31', '2026-03-01', '2026-01-01']]);

    // A weekly metric is due on the last day of the writer's week: Saturday for weeks from Sunday
    calendar.effective.mockResolvedValue({ timeZone: 'America/New_York', weekStart: 'sunday' });
    repository.query.mockResolvedValueOnce([row(4, 'week')]).mockResolvedValueOnce([]);
    await expect(service.dueCount(7, '2026-03-28')).resolves.toBe(1);
    expect(repository.query).toHaveBeenLastCalledWith(expect.any(String), [[4], ['2026-03-22']]);
    expect(calendar.effective).toHaveBeenCalledWith(7);
  });
});
