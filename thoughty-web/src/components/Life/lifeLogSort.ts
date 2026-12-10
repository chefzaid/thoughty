import type { LifeLogField, LifeLogItem } from '../../services/api';
import { LIFE_LOG_STATUSES, valueOf } from './lifeLogs';

/**
 * Sorting a log's items (ADR 0029 › Logs): by their day (newest first, as the API lists them, or oldest first), their
 * title, their status, or any field: numbers, amounts, ratings and yes or no highest first, a choice in its options'
 * order, words from A to Z, dates earliest first. Items without the value go last.
 */

export type LifeLogSort = 'newest' | 'oldest' | 'title' | 'status' | `field:${number}`;

/** How a field sorts: highest first, in order (A to Z, a choice's options), or earliest first. */
export const fieldSortWay = (field: Pick<LifeLogField, 'type'>): 'highest' | 'order' | 'earliest' => {
  if (field.type === 'date') return 'earliest';
  return field.type === 'text' || field.type === 'link' || field.type === 'choice' ? 'order' : 'highest';
};

/** A comparison putting the items without a key last. */
function byKey<T>(key: (item: LifeLogItem) => T | null, compare: (left: T, right: T) => number) {
  return (left: LifeLogItem, right: LifeLogItem): number => {
    const [a, b] = [key(left), key(right)];
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    return compare(a, b);
  };
}

const textOrder = (left: string, right: string) => left.localeCompare(right, undefined, { sensitivity: 'base', numeric: true });

type Compare = (left: LifeLogItem, right: LifeLogItem) => number;

const newest: Compare = byKey((item) => item.occurredOn, (left: string, right: string) => right.localeCompare(left));

/** The comparison a field sorts by. */
function fieldOrder(field: LifeLogField): Compare {
  const way = fieldSortWay(field);
  if (way === 'earliest') return byKey((item) => valueOf(item, field.id)?.date ?? null, (left: string, right: string) => left.localeCompare(right));
  if (field.type === 'text' || field.type === 'link') return byKey((item) => valueOf(item, field.id)?.text || null, textOrder);
  return byKey((item) => valueOf(item, field.id)?.value ?? null, way === 'order' ? (left: number, right: number) => left - right : (left: number, right: number) => right - left);
}

/** The comparison of a sort, before its ties are broken. */
function orderOf(sort: LifeLogSort, fields: readonly LifeLogField[]): Compare {
  switch (sort) {
    case 'oldest':
      return byKey((item) => item.occurredOn, (left: string, right: string) => left.localeCompare(right));
    case 'title':
      return (left, right) => textOrder(left.title, right.title);
    case 'status':
      return (left, right) => LIFE_LOG_STATUSES.indexOf(left.status) - LIFE_LOG_STATUSES.indexOf(right.status);
    default: {
      const field = fields.find((each) => `field:${each.id}` === sort);
      return field ? fieldOrder(field) : () => 0;
    }
  }
}

/**
 * The items in the order asked, ties broken by the newest first; the items given are not changed. Newest first is the
 * order the API lists them in, kept as it is.
 */
export function sortLogItems(items: readonly LifeLogItem[], sort: LifeLogSort, fields: readonly LifeLogField[]): LifeLogItem[] {
  const sorted = [...items];
  if (sort === 'newest') return sorted;
  const order = orderOf(sort, fields);
  sorted.sort((left, right) => order(left, right) || newest(left, right) || right.id - left.id);
  return sorted;
}
