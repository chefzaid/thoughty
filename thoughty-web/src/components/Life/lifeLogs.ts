import type { LifeLogField, LifeLogItem, LifeLogItemStatus, LifeLogItemValue, LifeLogRepeat, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { hoursText, LIFE_TEXT_MAX_LENGTH, parseLifeCell, TREND_MARKS, type LifeWords } from './lifeCells';
import { checkLifeValue, parseLifeValue, type LifeValueProblem } from './lifeValues';

/** Where an item stands, in the order a wish becomes done. */
export const LIFE_LOG_STATUSES = ['wishlist', 'planned', 'in_progress', 'done', 'abandoned'] as const satisfies readonly LifeLogItemStatus[];
export const LIFE_LOG_STATUS_KEYS: Record<LifeLogItemStatus, string> = {
  wishlist: 'lifeLogStatusWishlist',
  planned: 'lifeLogStatusPlanned',
  in_progress: 'lifeLogStatusInProgress',
  done: 'lifeLogStatusDone',
  abandoned: 'lifeLogStatusAbandoned',
};
/** The field types the logs offer, in the order the form lists them. */
export const LIFE_LOG_FIELD_TYPES = [
  'text',
  'number',
  'duration',
  'money',
  'rating',
  'boolean',
  'choice',
  'frequency',
  'trend',
  'date',
  'link',
] as const satisfies readonly LifeLogField['type'][];
export const LIFE_LOG_FIELD_TYPE_KEYS: Record<LifeLogField['type'], string> = {
  text: 'lifeLogFieldText',
  number: 'lifeLogFieldNumber',
  duration: 'lifeLogFieldDuration',
  money: 'lifeLogFieldMoney',
  rating: 'lifeLogFieldRating',
  boolean: 'lifeLogFieldBoolean',
  choice: 'lifeLogFieldChoice',
  frequency: 'lifeLogFieldFrequency',
  trend: 'lifeLogFieldTrend',
  date: 'lifeLogFieldDate',
  link: 'lifeLogFieldLink',
};

/** Which items a view shows: all, those that happened (done or under way), or one status. */
export type LifeLogFilter = 'all' | 'logged' | LifeLogItemStatus;

/** How each repeat is named: in the item's form and beside a repeating item. */
export const LIFE_LOG_REPEAT_KEYS: Readonly<Record<LifeLogRepeat, string>> = { week: 'lifeLogItemRepeatWeek', month: 'lifeLogItemRepeatMonth', year: 'lifeLogItemRepeatYear' };

/** Whether an item happened, or is happening: it counts in the matrix by the day it began. */
export const isLogged = (item: Pick<LifeLogItem, 'status'>): boolean => item.status === 'done' || item.status === 'in_progress';

export function filterLogItems(items: readonly LifeLogItem[], filter: LifeLogFilter): LifeLogItem[] {
  if (filter === 'all') return [...items];
  return items.filter((item) => (filter === 'logged' ? isLogged(item) : item.status === filter));
}

export const valueOf = (item: Pick<LifeLogItem, 'values'>, fieldId: number): LifeLogItemValue | undefined =>
  item.values.find((value) => value.fieldId === fieldId);

/** A field read as a metric of its kind, for the checks and words the grids already have: an amount is a number. */
export function fieldAsMetric(field: LifeLogField): LifeMetric {
  return { ...field, type: field.type === 'money' ? 'number' : field.type, frequency: 'year', direction: 'neutral' } as unknown as LifeMetric;
}

/** An amount in the field's currency: `$640.50` in English with a dollar or a pound, `640,50 €` otherwise. */
export function moneyText(amount: number, unit: string | null, language: string): string {
  const number = new Intl.NumberFormat(language, { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
  if (!unit) return number;
  return language === 'en' && (unit === '$' || unit === '£') ? `${unit}${number}` : `${number} ${unit}`;
}

/** A day as the reader writes it, without a time zone moving it. */
export function dayText(day: string, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

/** An item's days: one day, or the first and the last of an item that lasted. */
export function itemDaysText(item: Pick<LifeLogItem, 'occurredOn' | 'endedOn'>, language: string): string {
  if (!item.occurredOn) return '';
  const start = dayText(item.occurredOn, language);
  return item.endedOn && item.endedOn !== item.occurredOn ? `${start} – ${dayText(item.endedOn, language)}` : start;
}

/** A field's value as shown: a choice's word, yes or no, a rating with its word, an amount, a day, a link's address, words. */
export function fieldValueText(field: LifeLogField, value: LifeLogItemValue | undefined, words: LifeWords, language: string): string {
  if (!value) return '';
  if (value.text !== null) return value.text;
  if (value.date !== null) return dayText(value.date, language);
  if (value.value === null) return '';
  const formatter = new Intl.NumberFormat(language, { maximumFractionDigits: 6 });
  const number = formatter.format(value.value);
  switch (field.type) {
    case 'choice':
      return field.labels.find((option) => option.value === value.value)?.label ?? number;
    case 'boolean':
      return value.value === 1 ? words.yes : words.no;
    case 'frequency':
      return words.frequency[value.value] ?? number;
    case 'trend': {
      const mark = TREND_MARKS[value.value + 2];
      const label = words.trend[value.value + 2];
      return mark && label ? `${mark} · ${label}` : number;
    }
    case 'duration':
      if (field.unit === 'hours') {
        const formatted = hoursText(value.value, (n) => formatter.format(n));
        return formatted.includes(':') ? formatted : `${formatted} ${field.unit}`;
      }
      return field.unit ? `${number} ${field.unit}` : number;
    case 'rating': {
      const label = field.labels.find((option) => option.value === value.value)?.label;
      return label ? `${number} · ${label}` : number;
    }
    case 'money':
      return moneyText(value.value, field.unit, language);
    default:
      return field.unit ? `${number} ${field.unit}` : number;
  }
}

/** Whether a link is one the page may open: a web address. */
export function isWebLink(text: string): boolean {
  try {
    const url = new URL(text);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/** What an item's field is sent as, from what the form holds, or why it cannot be. Empty text clears the field. */
export type ParsedFieldInput = { readonly input: { value?: number; text?: string; date?: string } | null } | { readonly problem: LifeValueProblem };

/**
 * Reads a field's input as the form holds it: a number typed with a point or a comma (a rating's whole value within
 * its scale, a number or an amount within its range), a choice's key or yes (1) or no (0) picked from a list, words, a
 * web link, or a day (`YYYY-MM-DD`).
 */
export function parseFieldInput(field: LifeLogField, raw: string, words: LifeWords, format: (value: number) => string): ParsedFieldInput {
  const text = raw.trim();
  if (text === '') return { input: null };
  switch (field.type) {
    case 'text':
      return text.length > LIFE_TEXT_MAX_LENGTH ? { problem: { key: 'lifeValueTextTooLong', params: { count: LIFE_TEXT_MAX_LENGTH } } } : { input: { text } };
    case 'link':
      return isWebLink(text) ? { input: { text } } : { problem: { key: 'lifeLogLinkInvalid' } };
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? { input: { date: text } } : { problem: { key: 'lifeLogDateInvalid' } };
    case 'choice':
    case 'boolean':
    case 'frequency':
    case 'trend':
      return { input: { value: Number(text) } };
    case 'duration': {
      const parsed = parseLifeCell(fieldAsMetric(field), text, words, format);
      if (parsed.kind === 'value' && parsed.value.value !== null) return { input: { value: parsed.value.value } };
      return { problem: parsed.kind === 'invalid' ? parsed.problem : { key: 'lifeValueNotANumber' } };
    }
    default: {
      const parsed = parseLifeValue(text, words.notApplicable);
      if (parsed.kind !== 'number') return { problem: { key: 'lifeValueNotANumber' } };
      const problem = checkLifeValue(fieldAsMetric(field), parsed.value, format);
      return problem ? { problem } : { input: { value: parsed.value } };
    }
  }
}

/** The text a form starts from for an item's field: a number with the reader's decimal mark, a key, words or a day. */
export function fieldInputText(value: LifeLogItemValue | undefined, format: (value: number) => string): string {
  if (!value) return '';
  if (value.text !== null) return value.text;
  if (value.date !== null) return value.date;
  return value.value === null ? '' : format(value.value);
}

/** Items grouped by a choice field's options, in the options' order, those without one last. */
export function groupLogItems(items: readonly LifeLogItem[], field: LifeLogField | null, t: TranslationFunction): { key: string; title: string | null; items: LifeLogItem[] }[] {
  if (!field) return [{ key: 'all', title: null, items: [...items] }];
  const groups = field.labels.map((option) => ({
    key: String(option.value),
    title: option.label,
    items: items.filter((item) => valueOf(item, field.id)?.value === option.value),
  }));
  const none = items.filter((item) => valueOf(item, field.id)?.value == null);
  return [...groups, { key: 'none', title: t('lifeLogGroupNone'), items: none }].filter((group) => group.items.length > 0);
}
