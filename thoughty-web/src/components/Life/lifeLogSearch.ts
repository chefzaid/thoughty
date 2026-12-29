import type { LifeLogField, LifeLogItem } from '../../services/api';
import { valueOf } from './lifeLogs';

/**
 * Searching a log's items (ADR 0029 › Logs): an item matches when every word typed is found in its title, its tags, a
 * text or link field, or the label of a choice it holds, whatever the case and accents.
 */

const plain = (text: string) => text.toLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, '');

/** The words of an item a search reads. */
function itemWords(item: LifeLogItem, fields: readonly LifeLogField[]): string {
  const words = [item.title, ...item.tags];
  for (const field of fields) {
    const value = valueOf(item, field.id);
    if (value?.text) words.push(value.text);
    if (field.type === 'choice' && value?.value != null) words.push(field.labels.find((option) => option.value === value.value)?.label ?? '');
  }
  return plain(words.join(' '));
}

/** The items matching every word of `query`; all of them for an empty one. The items given are not changed. */
export function searchLogItems(items: readonly LifeLogItem[], query: string, fields: readonly LifeLogField[]): LifeLogItem[] {
  const terms = plain(query).split(/\s+/u).filter(Boolean);
  if (terms.length === 0) return [...items];
  return items.filter((item) => {
    const words = itemWords(item, fields);
    return terms.every((term) => words.includes(term));
  });
}

/** The fields an item can be filtered by: a choice, yes or no, how often, or a trend. */
export const filterFields = (fields: readonly LifeLogField[]) =>
  fields.filter((field) => field.type === 'choice' || field.type === 'boolean' || field.type === 'frequency' || field.type === 'trend');

/**
 * The items holding a field's value, `fieldId:value` (`32:1`, Europe in a Region field); all of them for an empty filter
 * or one naming a field the log no longer has.
 */
export function filterByField(items: readonly LifeLogItem[], filter: string, fields: readonly LifeLogField[]): LifeLogItem[] {
  const [fieldId, value] = filter.split(':').map(Number);
  const field = fields.find((each) => each.id === fieldId);
  if (!field || value === undefined || Number.isNaN(value)) return [...items];
  return items.filter((item) => valueOf(item, field.id)?.value === value);
}
