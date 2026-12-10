import type { components } from '../../src/generated/openapi';
import type { MockLifeState } from './mockApp.routes.life';

type LifeOnThisDayItem = components['schemas']['LifeOnThisDayItemDto'];

const MOCK_ON_THIS_DAY_ITEMS = 10;

/** A day moved on by whole years, 29 February on the 28th in a year without one, as PostgreSQL's date arithmetic does. */
function plusYears(day: string, years: number): string {
  const year = Number(day.slice(0, 4)) + years;
  const month = Number(day.slice(5, 7));
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${day.slice(5, 7)}-${String(Math.min(Number(day.slice(8, 10)), last)).padStart(2, '0')}`;
}

/**
 * `GET /api/life/on-this-day` as the API answers it: the items done or under way, in logs and areas still tracked, whose
 * days moved on by the fewest whole years (from their last year, then their first) hold `today`, the most recent first.
 */
export function mockLifeOnThisDay(life: MockLifeState, today: string): { items: LifeOnThisDayItem[] } {
  const year = Number(today.slice(0, 4));
  const items = life.logItems.flatMap((item) => {
    const log = life.logs.find((each) => each.id === item.logId);
    const area = log && life.areas.find((each) => each.id === log.areaId);
    if (!log || !area || log.archived || area.archived || !item.occurredOn || item.occurredOn >= today || !['done', 'in_progress'].includes(item.status)) return [];
    const first = item.occurredOn;
    const last = item.endedOn ?? item.occurredOn;
    const yearsAgo = [year - Number(last.slice(0, 4)), year - Number(first.slice(0, 4))]
      .find((years) => years >= 1 && plusYears(first, years) <= today && today <= plusYears(last, years));
    if (yearsAgo === undefined) return [];
    // The day that many years back, kept within the item's days (its first, it, or its last, whichever is between)
    const day = [first, plusYears(today, -yearsAgo), last].sort((left, right) => left.localeCompare(right))[1]!;
    return [{ yearsAgo, day, itemId: item.id, title: item.title, logId: log.id, logName: log.name, logIcon: log.icon ?? null, areaId: area.id, occurredOn: first, endedOn: item.endedOn ?? null }];
  });
  items.sort((left, right) => left.yearsAgo - right.yearsAgo || right.occurredOn.localeCompare(left.occurredOn) || left.itemId - right.itemId);
  return { items: items.slice(0, MOCK_ON_THIS_DAY_ITEMS) };
}
