import { describe, expect, it } from 'vitest';

import type { LifeLogItem } from '../../services/api';
import { calendarWeeks, itemsOn, openingMonth, shiftMonth } from './lifeLogCalendar';

const item = (id: number, occurredOn: string | null, endedOn: string | null = null) => ({ id, title: `Item ${id}`, status: 'done', occurredOn, endedOn, values: [] }) as unknown as LifeLogItem;

describe('a log’s calendar', () => {
  it('lays a month out in weeks from the writer’s week start, with the days of the months around', () => {
    const monday = calendarWeeks('2025-12', 'monday');
    expect(monday.map((week) => week[0])).toEqual(['2025-12-01', '2025-12-08', '2025-12-15', '2025-12-22', '2025-12-29']);
    expect(monday.at(-1)).toEqual(['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']);
    expect(calendarWeeks('2025-12', 'sunday').map((week) => week[0])).toEqual(['2025-11-30', '2025-12-07', '2025-12-14', '2025-12-21', '2025-12-28']);
    expect(calendarWeeks('2026-02', 'monday').map((week) => week[0])).toEqual(['2026-01-26', '2026-02-02', '2026-02-09', '2026-02-16', '2026-02-23']);
  });

  it('puts an item on each of its days, the earliest begun first, and none without a day', () => {
    const items = [item(1, '2025-12-10'), item(2, '2025-12-08', '2025-12-14'), item(3, null), item(4, '2025-12-11')];
    expect(itemsOn(items, '2025-12-10').map((each) => each.id)).toEqual([2, 1]);
    expect(itemsOn(items, '2025-12-14').map((each) => each.id)).toEqual([2]);
    expect(itemsOn(items, '2025-12-15')).toEqual([]);
  });

  it('opens on the latest month an item began in up to today, and moves by months across years', () => {
    expect(openingMonth([item(1, '2025-12-08'), item(2, '2026-01-03'), item(3, '2027-01-01'), item(4, null)], '2026-01-10')).toBe('2026-01');
    expect(openingMonth([], '2026-01-10')).toBe('2026-01');
    expect([shiftMonth('2025-12', 1), shiftMonth('2026-01', -1), shiftMonth('2026-03', -14)]).toEqual(['2026-01', '2025-12', '2025-01']);
  });
});
