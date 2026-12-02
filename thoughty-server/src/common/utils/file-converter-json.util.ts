import { normalizeEntryTitle, normalizeTimeOfDay } from './entry-order.util';
import {
  type EntryData,
  importedAlsoIn,
  importedVisibility,
  moodFields,
  normalizeEntryDate,
  type ParsedEntry,
  sealedUntilText,
  sortEntries,
} from './file-converter-entry.util';
import { entryLocationOf, normalizeEntryLocation } from './entry-location.util';

/**
 * Generate JSON export content from entries. Places stay out unless `includeLocation` asks for them.
 */
export function generateJsonFile(entries: EntryData[], includeVisibility = false, includeLocation = false): string {
  const sorted = sortEntries(entries);

  const exportEntries = sorted.map((entry) => {
    const title = normalizeEntryTitle(entry.title);
    const time = normalizeTimeOfDay(entry.timeOfDay);
    const obj: Record<string, unknown> = {
      date: normalizeEntryDate(entry.date),
      index: entry.index,
      ...(time && { time }),
      ...(title && { title }),
      ...moodFields(entry.mood, entry.feelings),
      tags: entry.tags || [],
      content: entry.content || '',
      format: entry.format || 'plain',
    };
    if (includeVisibility) {
      obj.visibility = entry.visibility || 'private';
    }
    const location = includeLocation ? entryLocationOf(entry) : null;
    if (location) {
      obj.location = location;
    }
    if (entry.diaryName) {
      obj.diary = entry.diaryName;
    }
    if (entry.author !== undefined) {
      obj.author = entry.author;
    }
    if (entry.alsoIn?.length) {
      obj.alsoIn = entry.alsoIn;
    }
    const sealedUntil = sealedUntilText(entry);
    if (sealedUntil) {
      obj.sealedUntil = sealedUntil;
    }
    return obj;
  });

  return JSON.stringify({ entries: exportEntries }, null, 2);
}

/**
 * Parse JSON file content into entry objects
 */
export function parseJsonFile(content: string): ParsedEntry[] {
  const data = JSON.parse(content);
  const rawEntries = Array.isArray(data) ? data : data.entries;

  if (!Array.isArray(rawEntries)) {
    return [];
  }

  return rawEntries
    .filter((e: Record<string, unknown>): e is Record<string, unknown> & { date: string; content: string } =>
      typeof e.date === 'string' && e.date.length > 0 && typeof e.content === 'string' && e.content.trim().length > 0
    )
    .map((e: Record<string, unknown> & { date: string; content: string }) => {
      const entry: ParsedEntry = {
        date: e.date.split('T')[0],
        index: typeof e.index === 'number' ? e.index : 1,
        tags: Array.isArray(e.tags) ? (e.tags as string[]).map(String) : [],
        content: e.content.trim(),
        format: e.format === 'markdown' ? 'markdown' : 'plain',
      };
      const title = typeof e.title === 'string' ? normalizeEntryTitle(e.title) : null;
      if (title) {
        entry.title = title;
      }
      const time = typeof e.time === 'string' ? normalizeTimeOfDay(e.time) : null;
      if (time) {
        entry.timeOfDay = time;
      }
      Object.assign(entry, moodFields(e.mood, e.feelings));
      const location = normalizeEntryLocation(e.location);
      if (location) {
        entry.location = location;
      }
      const visibility = importedVisibility(e.visibility);
      if (visibility) {
        entry.visibility = visibility;
      }
      if (typeof e.diary === 'string' && e.diary.trim()) {
        entry.diaryName = e.diary.trim();
      }
      Object.assign(entry, importedAlsoIn(Array.isArray(e.alsoIn) ? e.alsoIn : []));
      return entry;
    });
}
