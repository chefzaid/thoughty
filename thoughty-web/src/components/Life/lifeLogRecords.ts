import type { LifeLogField, LifeLogItem } from '../../services/api';
import { valueOf } from './lifeLogs';

/**
 * A log's records (ADR 0029 › Logs): for each kind of item (each exercise of a lifting log, by a text or choice field)
 * or for the whole log, the best of a number field (the heaviest load: a personal record) with its day, the latest
 * with its day, how it moved from the first, and the average. Pure functions over the items, the newest first as the API lists them.
 */

/** The fields a record can be the best of: those holding numbers. */
export const recordFields = (fields: readonly LifeLogField[]) => fields.filter((field) => ['number', 'money', 'rating', 'duration'].includes(field.type));
/** The number fields a volume multiplies (sets × reps × load), when a log has two or more of them. */
export const volumeFields = (fields: readonly LifeLogField[]) => {
  const numbers = fields.filter((field) => field.type === 'number');
  return numbers.length >= 2 ? numbers : [];
};

/** How a record reads an item's number: one field's value, or the product of several (a volume). */
export type RecordReader = (item: LifeLogItem) => number | null;

export const fieldReader = (field: LifeLogField): RecordReader => (item) => valueOf(item, field.id)?.value ?? null;

/** The product of the fields' values, or null when one is missing. */
export const productReader = (fields: readonly LifeLogField[]): RecordReader => (item) => {
  let product = 1;
  for (const field of fields) {
    const value = valueOf(item, field.id)?.value;
    if (value == null) return null;
    product *= value;
  }
  return product;
};

/** The fields records can be kept for each of: words and choices. */
export const recordGroupFields = (fields: readonly LifeLogField[]) => fields.filter((field) => field.type === 'text' || field.type === 'choice');

export interface LifeLogRecord {
  /** The kind's key and name: the words as first written, or the choice's label; null for the whole log. */
  readonly key: string;
  readonly name: string | null;
  readonly best: { readonly value: number; readonly item: LifeLogItem };
  readonly latest: { readonly value: number; readonly item: LifeLogItem };
  /** The latest less the first. */
  readonly change: number;
  /** The mean of every value, to two decimals. */
  readonly average: number;
  /** How many items hold the field. */
  readonly count: number;
}

const groupOf = (item: LifeLogItem, field: LifeLogField | null): { key: string; name: string | null } | null => {
  if (!field) return { key: '', name: null };
  const value = valueOf(item, field.id);
  if (field.type === 'choice') {
    const label = field.labels.find((option) => option.value === value?.value)?.label;
    return label ? { key: String(value!.value), name: label } : null;
  }
  const text = value?.text?.trim();
  return text ? { key: text.toLocaleLowerCase(), name: text } : null;
};

/**
 * The records of what `read` reads (a field, or a volume) for each kind of `by` (or the whole log when null), those with the most items first, then by
 * name. An item counts once it has a day and the field's value; the best is the highest (the earliest of equal ones),
 * the latest the one of the latest day.
 */
export function logRecords(items: readonly LifeLogItem[], read: RecordReader, by: LifeLogField | null): LifeLogRecord[] {
  const dated = items
    .flatMap((item) => {
      const value = read(item);
      const group = groupOf(item, by);
      return item.occurredOn && value != null && group ? [{ item, value, group, day: item.occurredOn }] : [];
    })
    .sort((left, right) => left.day.localeCompare(right.day) || left.item.id - right.item.id);
  const groups = new Map<string, typeof dated>();
  for (const entry of dated) groups.set(entry.group.key, [...(groups.get(entry.group.key) ?? []), entry]);
  const records = [...groups.values()].map((entries): LifeLogRecord => {
    const best = entries.reduce((top, entry) => (entry.value > top.value ? entry : top));
    const first = entries[0]!;
    const latest = entries.at(-1)!;
    return {
      key: first.group.key,
      name: first.group.name,
      best: { value: best.value, item: best.item },
      latest: { value: latest.value, item: latest.item },
      change: latest.value - first.value,
      average: Math.round((entries.reduce((total, entry) => total + entry.value, 0) / entries.length) * 100) / 100,
      count: entries.length,
    };
  });
  records.sort((left, right) => right.count - left.count || (left.name ?? '').localeCompare(right.name ?? ''));
  return records;
}
