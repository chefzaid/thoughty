import type { components } from '../../src/generated/openapi';
import type { MockLifeState } from './mockApp.routes.life';

type LifeOnThisDayItem = components['schemas']['LifeOnThisDayItemDto'];
type LifeOnThisDayValue = components['schemas']['LifeOnThisDayValueDto'];
type LifeUpcomingItem = components['schemas']['LifeUpcomingItemDto'];

const MOCK_ON_THIS_DAY_ITEMS = 10;
const MOCK_ON_THIS_DAY_VALUES = 12;
const MOCK_UPCOMING_ITEMS = 10;
const MOCK_UPCOMING_DAYS = 30;
const VALUE_TYPES = new Set(['rating', 'number', 'duration', 'boolean', 'choice']);

/** A day moved on by whole years, 29 February on the 28th in a year without one, as PostgreSQL's date arithmetic does. */
function plusYears(day: string, years: number): string {
  const year = Number(day.slice(0, 4)) + years;
  const month = Number(day.slice(5, 7));
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${day.slice(5, 7)}-${String(Math.min(Number(day.slice(8, 10)), last)).padStart(2, '0')}`;
}

/**
 * `GET /api/life/on-this-day` as the API answers it: the items done or under way, in logs and areas still tracked, whose
 * days moved on by the fewest whole years (from their last year, then their first) hold `today`, the most recent first,
 * plus upcoming planned items (appointments, check-ups) within the next 30 days.
 */
export function mockLifeOnThisDay(life: MockLifeState, today: string): { items: LifeOnThisDayItem[]; values: LifeOnThisDayValue[]; upcoming: LifeUpcomingItem[] } {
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
  return { items: items.slice(0, MOCK_ON_THIS_DAY_ITEMS), values: pastValues(life, today), upcoming: upcomingItems(life, today) };
}

function upcomingItems(life: MockLifeState, today: string): LifeUpcomingItem[] {
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  const found = life.logItems.flatMap((item) => {
    const log = life.logs.find((each) => each.id === item.logId);
    const area = log && life.areas.find((each) => each.id === log.areaId);
    if (!log || !area || log.archived || area.archived || item.status !== 'planned' || !item.occurredOn) return [];
    const daysUntil = Math.round((Date.parse(`${item.occurredOn}T00:00:00Z`) - todayMs) / (24 * 60 * 60 * 1000));
    if (daysUntil < 0 || daysUntil > MOCK_UPCOMING_DAYS) return [];
    return [{
      itemId: item.id, title: item.title, logId: log.id, logName: log.name, logIcon: log.icon ?? null,
      areaId: area.id, areaName: area.name, occurredOn: item.occurredOn, endedOn: item.endedOn ?? null, daysUntil,
    }];
  });
  found.sort((left, right) => left.occurredOn.localeCompare(right.occurredOn) || left.itemId - right.itemId);
  return found.slice(0, MOCK_UPCOMING_ITEMS);
}

/** The daily values read as one number on `today`'s month and day up to 50 years back, the most recent first. */
function pastValues(life: MockLifeState, today: string): LifeOnThisDayValue[] {
  const values = life.values.flatMap((value) => {
    const metric = life.metrics.find((each) => each.id === value.metricId);
    const area = metric && life.areas.find((each) => each.id === metric.areaId);
    if (!metric || !area || metric.archived || area.archived || metric.frequency !== 'day' || !VALUE_TYPES.has(metric.type)) return [];
    const yearsAgo = Number(today.slice(0, 4)) - Number(value.period.slice(0, 4));
    if (yearsAgo < 1 || yearsAgo > 50 || plusYears(today, -yearsAgo) !== value.period || value.notApplicable || value.value === null) return [];
    return [{
      yearsAgo, day: value.period, metricId: metric.id, metricName: metric.name, areaId: area.id, areaName: area.name, areaIcon: area.icon ?? null,
      type: metric.type as LifeOnThisDayValue['type'], unit: metric.unit, minValue: metric.minValue, maxValue: metric.maxValue, labels: metric.labels, value: value.value,
    }];
  });
  values.sort((left, right) => left.yearsAgo - right.yearsAgo || left.areaId - right.areaId || left.metricId - right.metricId);
  return values.slice(0, MOCK_ON_THIS_DAY_VALUES);
}
