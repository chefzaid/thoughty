import type { LifeLog } from '../../services/api';
import type { LifeWords } from './lifeCells';

/** Matches the server's per-item tag limit (`LIFE_LOG_ITEM_TAG_LIMIT`). */
export const LIFE_LOG_ITEM_TAG_LIMIT = 20;

/**
 * Builds a concise plain-text description of a log item from its log name, title and filled fields for `POST
 * /api/ai/suggest-tags`. Raw URLs are left out; choices and booleans use their human labels.
 */
export function logItemAutoTagText(
  log: Pick<LifeLog, 'name' | 'fields'>,
  title: string,
  inputs: Readonly<Record<number, string>>,
  words: Pick<LifeWords, 'yes' | 'no'> & Partial<Pick<LifeWords, 'frequency' | 'trend'>>,
): string {
  const cleanTitle = title.trim();
  if (!cleanTitle) return '';
  const lines = [`${log.name}: ${cleanTitle}`];
  for (const field of log.fields) {
    if (field.type === 'link') continue;
    const raw = (inputs[field.id] ?? '').trim();
    if (!raw) continue;
    let formatted = raw;
    if (field.type === 'choice') {
      formatted = field.labels.find((option) => String(option.value) === raw)?.label ?? raw;
    } else if (field.type === 'boolean') {
      formatted = raw === '1' ? words.yes : words.no;
    } else if (field.type === 'frequency') {
      formatted = words.frequency?.[Number(raw)] ?? raw;
    } else if (field.type === 'trend') {
      formatted = words.trend?.[Number(raw) + 2] ?? raw;
    } else if (field.unit) {
      formatted = `${raw} ${field.unit}`;
    }
    lines.push(`${field.name}: ${formatted}`);
  }
  return lines.join('\n');
}

/** Merges suggested tags into the item's existing tags without case-insensitive duplicates, capped at `limit`. */
export function mergeSuggestedLogTags(
  existing: readonly string[],
  suggested: readonly string[],
  limit = LIFE_LOG_ITEM_TAG_LIMIT,
): { readonly tags: string[]; readonly added: number } {
  const next = [...existing];
  const seen = new Set(existing.map((tag) => tag.trim().toLowerCase()));
  let added = 0;
  for (const raw of suggested) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    if (next.length >= limit) break;
    seen.add(key);
    next.push(clean);
    added += 1;
  }
  return { tags: next, added };
}
