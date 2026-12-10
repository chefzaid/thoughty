import { describe, expect, it } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { metric, t } from './life.test-helpers';
import { hasChart, hasSpan, latestEvents, latestItems, showsMetric, widgetAreaIds, widgetMetrics, widgetTitle } from './lifeWidgets';

const item = (id: number, status: LifeLogItem['status'], occurredOn: string | null, endedOn: string | null = null): LifeLogItem =>
  ({ id, logId: 4, title: `Item ${id}`, status, occurredOn, endedOn, repeatEvery: null, repeatUntil: null, tags: [], values: [], createdAt: '', updatedAt: '' });
const books = { id: 4, areaId: 2, name: 'Books' } as LifeLog;

describe('dashboard widgets', () => {
  const happiness = metric({ id: 1, areaId: 1 });
  const checkup = metric({ id: 2, areaId: 2, frequency: 'year' });
  const notes = metric({ id: 3, areaId: 2, type: 'text' });
  const stretched = metric({ id: 4, areaId: 3, type: 'boolean', frequency: 'day', habit: true });

  it('says what each kind reads', () => {
    expect(['metric', 'latest'].every((kind) => showsMetric(kind as never))).toBe(true);
    expect(showsMetric('log')).toBe(false);
    expect(hasChart('scores')).toBe(true);
    expect(hasChart('wheel')).toBe(false);
    expect(hasSpan('wheel')).toBe(true);
    expect(hasSpan('metric')).toBe(false);
  });

  it('offers the metrics a widget can show, a heatmap one tracked quarterly or more often', () => {
    expect(widgetMetrics([happiness, checkup, notes, metric({ id: 5, archived: true })], null).map((each) => each.id)).toEqual([1, 2]);
    expect(widgetMetrics([happiness, checkup], 'heatmap').map((each) => each.id)).toEqual([1]);
  });

  it('names a widget after its metric or log, or after what it shows', () => {
    expect(widgetTitle({ kind: 'metric', metricId: 1, logId: null, span: null }, [happiness], [], t)).toBe('Happiness');
    expect(widgetTitle({ kind: 'log', metricId: null, logId: 4, span: null }, [], [books], t)).toBe('Books');
    expect(widgetTitle({ kind: 'latest', metricId: 9, logId: null, span: null }, [happiness], [], t)).toBe('What this widget showed is no longer there.');
    expect(widgetTitle({ kind: 'scores', metricId: null, logId: null, span: 'quarter' }, [], [], t)).toBe('Scores quarter by quarter');
    expect(widgetTitle({ kind: 'moods', metricId: null, logId: null, span: null }, [], [], t)).toBe('Moods');
    expect(widgetTitle({ kind: 'events', metricId: null, logId: null, span: null }, [], [], t)).toBe('Life events');
  });

  it('lists the latest life events, the most recent first', () => {
    const event = (id: number, date: string) => ({ id, entryId: id, date, title: null, excerpt: '', areaId: null, impact: 1 as const, photos: [] });
    const events = [event(1, '2026-01-01'), event(2, '2026-03-01'), event(3, '2026-01-01'), event(4, '2019-01-01')];
    expect(latestEvents(events).map((each) => each.id)).toEqual([2, 3, 1, 4]);
    expect(latestEvents(events, 2).map((each) => each.id)).toEqual([2, 3]);
  });

  it('lists a log’s latest items done or under way, the most recent first', () => {
    const items = [item(1, 'done', '2026-01-01'), item(2, 'wishlist', null), item(3, 'in_progress', '2026-03-01'), item(4, 'done', '2025-12-01', '2026-02-01')];
    expect(latestItems(items).map((each) => each.id)).toEqual([3, 4, 1]);
    expect(latestItems(items, 1).map((each) => each.id)).toEqual([3]);
  });

  it('reads the areas of the metrics shown and of the habits', () => {
    expect(widgetAreaIds([{ kind: 'metric', metricId: 2 }, { kind: 'latest', metricId: 1 }, { kind: 'habits', metricId: null }, { kind: 'scores', metricId: null }], [happiness, checkup, stretched]))
      .toEqual([1, 2, 3]);
    expect(widgetAreaIds([{ kind: 'goals', metricId: null }], [happiness])).toEqual([]);
  });
});
