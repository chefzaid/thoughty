import type { LifeLogItem } from '../../services/api';
import { weekStartOf, type WeekStart } from '../../utils/writersCalendar';

/**
 * A log's calendar view (ADR 0029 › Logs): a month as weeks of seven days from the writer's week start, each item on
 * every day it covered, from the day it happened to its last day. Pure functions over the items and days (`YYYY-MM-DD`).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const dayAfter = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** The month (`YYYY-MM`) `by` months after `month`, or before it for a negative `by`. */
export function shiftMonth(month: string, by: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** The weeks that hold `month`, each its seven days in order from the week start; days of the months around included. */
export function calendarWeeks(month: string, weekStart: WeekStart): string[][] {
  const next = `${shiftMonth(month, 1)}-01`;
  const weeks: string[][] = [];
  for (let start = weekStartOf(`${month}-01`, weekStart); start < next; start = dayAfter(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => dayAfter(start, index)));
  }
  return weeks;
}

/** The items whose days hold `day`, the earliest begun first. */
export function itemsOn(items: readonly LifeLogItem[], day: string): LifeLogItem[] {
  return items
    .filter((item) => item.occurredOn !== null && item.occurredOn <= day && day <= (item.endedOn ?? item.occurredOn))
    .sort((left, right) => (left.occurredOn ?? '').localeCompare(right.occurredOn ?? '') || left.id - right.id);
}

/** The month the calendar opens on: the latest month an item began in up to `today`, else the month of `today`. */
export function openingMonth(items: readonly LifeLogItem[], today: string): string {
  const days = items.flatMap((item) => (item.occurredOn && item.occurredOn <= today ? [item.occurredOn] : [])).sort((left, right) => left.localeCompare(right));
  return (days.at(-1) ?? today).slice(0, 7);
}
