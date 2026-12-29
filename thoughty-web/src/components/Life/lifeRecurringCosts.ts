import type { LifeLog, LifeLogItem, LifeLogRepeat } from '../../services/api';
import { valueOf } from './lifeLogs';

/**
 * Recurring bills and subscription inventory calculations over repeating log items (`repeatEvery` + `occurredOn`):
 * next renewal dates, renewal/cancel reminder window, monthly equivalent cost, and annualized yearly cost.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const ANNUAL_MULTIPLIER: Readonly<Record<LifeLogRepeat, number>> = { week: 52, month: 12, year: 1 };

export const DEFAULT_RENEWAL_REMINDER_DAYS = 30;

export interface RecurringLogEntry {
  readonly item: LifeLogItem;
  readonly repeatEvery: LifeLogRepeat;
  /** Next renewal date (`YYYY-MM-DD`) on or after `today`, or null if no renewal remains before `repeatUntil`. */
  readonly nextRenewal: string | null;
  /** Whole calendar days from `today` to `nextRenewal` (`0` = today), or null when `nextRenewal` is null. */
  readonly daysUntil: number | null;
  /** Amount from the log's primary money field, when present. */
  readonly amount: number | null;
  /** Annualized cost (`amount * 52 | 12 | 1`), when `amount` is present. */
  readonly yearlyCost: number | null;
  /** Whether the next renewal falls within the reminder window (`0..reminderWindowDays`). */
  readonly dueSoon: boolean;
  /** Whether `repeatUntil` falls within the reminder window (`0..reminderWindowDays`). */
  readonly endingSoon: boolean;
}

export interface RecurringLogSummary {
  readonly activeCount: number;
  readonly currency: string | null;
  readonly hasAmounts: boolean;
  readonly monthlyTotal: number;
  readonly yearlyTotal: number;
  readonly entries: readonly RecurringLogEntry[];
  readonly upcoming: readonly RecurringLogEntry[];
}

function parseUtcDay(day: string): { year: number; month: number; date: number; ms: number } {
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  const date = Number(day.slice(8, 10));
  return { year, month, date, ms: Date.UTC(year, month - 1, date) };
}

function formatUtcDay(year: number, month: number, date: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Whole calendar days from `from` to `to` (`YYYY-MM-DD`). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseUtcDay(to).ms - parseUtcDay(from).ms) / DAY_MS);
}

/** Adds `steps` occurrences of `repeatEvery` to `anchorDay`, clamping month-end days (e.g. Jan 31 -> Feb 28/29). */
export function advanceRepeat(anchorDay: string, repeatEvery: LifeLogRepeat, steps: number): string {
  const { year, month, date, ms } = parseUtcDay(anchorDay);
  if (repeatEvery === 'week') {
    return new Date(ms + steps * 7 * DAY_MS).toISOString().slice(0, 10);
  }
  if (repeatEvery === 'month') {
    const totalMonths = year * 12 + (month - 1) + steps;
    const nextYear = Math.floor(totalMonths / 12);
    const nextMonth = (totalMonths % 12) + 1;
    return formatUtcDay(nextYear, nextMonth, Math.min(date, daysInMonth(nextYear, nextMonth)));
  }
  const nextYear = year + steps;
  return formatUtcDay(nextYear, month, Math.min(date, daysInMonth(nextYear, month)));
}

/** Whether a repeating log item is currently active on `today` (not abandoned/wishlist and not past `repeatUntil`). */
export function isActiveRecurring(item: Pick<LifeLogItem, 'status' | 'occurredOn' | 'repeatEvery' | 'repeatUntil'>, today: string): boolean {
  if (!item.repeatEvery || !item.occurredOn) return false;
  if (item.status === 'abandoned' || item.status === 'wishlist') return false;
  if (item.repeatUntil !== null && item.repeatUntil < today) return false;
  return true;
}

/** Next renewal date on or after `today` for an active repeating item, or null if none remains before `repeatUntil`. */
export function nextRenewalDate(
  item: Pick<LifeLogItem, 'status' | 'occurredOn' | 'repeatEvery' | 'repeatUntil'>,
  today: string,
): { date: string; daysUntil: number } | null {
  if (!isActiveRecurring(item, today) || !item.repeatEvery || !item.occurredOn) return null;
  let next: string;
  if (item.occurredOn >= today) {
    next = item.occurredOn;
  } else {
    const anchor = parseUtcDay(item.occurredOn);
    const current = parseUtcDay(today);
    let steps = 0;
    if (item.repeatEvery === 'week') {
      steps = Math.ceil((current.ms - anchor.ms) / (7 * DAY_MS));
    } else if (item.repeatEvery === 'month') {
      steps = (current.year - anchor.year) * 12 + (current.month - anchor.month);
    } else {
      steps = current.year - anchor.year;
    }
    if (steps < 0) steps = 0;
    next = advanceRepeat(item.occurredOn, item.repeatEvery, steps);
    while (next < today) {
      steps += 1;
      next = advanceRepeat(item.occurredOn, item.repeatEvery, steps);
    }
  }
  if (item.repeatUntil !== null && next > item.repeatUntil) return null;
  return { date: next, daysUntil: daysBetween(today, next) };
}

/** Summarizes active repeating items, their next renewal dates, upcoming reminders, and monthly/yearly costs. */
export function summarizeRecurringLog(
  log: Pick<LifeLog, 'fields'>,
  items: readonly LifeLogItem[],
  today: string,
  reminderWindowDays = DEFAULT_RENEWAL_REMINDER_DAYS,
): RecurringLogSummary {
  const moneyField = log.fields.find((field) => field.type === 'money') ?? null;
  const entries: RecurringLogEntry[] = [];
  let yearlyTotal = 0;
  let hasAmounts = false;

  for (const item of items) {
    if (!isActiveRecurring(item, today) || !item.repeatEvery) continue;
    const renewal = nextRenewalDate(item, today);
    const rawAmount = moneyField ? valueOf(item, moneyField.id)?.value ?? null : null;
    const amount = rawAmount !== null && Number.isFinite(rawAmount) ? rawAmount : null;
    const yearlyCost = amount !== null ? amount * ANNUAL_MULTIPLIER[item.repeatEvery] : null;
    if (yearlyCost !== null) {
      yearlyTotal += yearlyCost;
      hasAmounts = true;
    }
    const dueSoon = renewal !== null && renewal.daysUntil >= 0 && renewal.daysUntil <= reminderWindowDays;
    const endingSoon = item.repeatUntil !== null && item.repeatUntil >= today && daysBetween(today, item.repeatUntil) <= reminderWindowDays;
    entries.push({
      item,
      repeatEvery: item.repeatEvery,
      nextRenewal: renewal?.date ?? null,
      daysUntil: renewal?.daysUntil ?? null,
      amount,
      yearlyCost,
      dueSoon,
      endingSoon,
    });
  }

  entries.sort((left, right) => {
    if (left.nextRenewal && right.nextRenewal) return left.nextRenewal.localeCompare(right.nextRenewal) || left.item.title.localeCompare(right.item.title);
    if (left.nextRenewal) return -1;
    if (right.nextRenewal) return 1;
    return left.item.title.localeCompare(right.item.title);
  });

  const upcoming = entries.filter((entry) => entry.dueSoon || entry.endingSoon);
  return {
    activeCount: entries.length,
    currency: moneyField?.unit ?? null,
    hasAmounts,
    monthlyTotal: Number((yearlyTotal / 12).toFixed(2)),
    yearlyTotal: Number(yearlyTotal.toFixed(2)),
    entries,
    upcoming,
  };
}
