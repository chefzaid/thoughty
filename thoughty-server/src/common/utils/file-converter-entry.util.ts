import { normalizeFeelings, normalizeMood } from './entry-mood.util';
import type { EntryLocation } from './entry-location.util';

export interface ParsedEntry {
  date: string;
  index: number;
  title?: string;
  timeOfDay?: string;
  mood?: number;
  feelings?: string[];
  /** Only a JSON file carries a place. */
  location?: EntryLocation;
  tags: string[];
  content: string;
  format: EntryFormat;
  /** Never `selected`: a file does not say who an entry was shared with (see {@link importedVisibility}). */
  visibility?: 'public' | 'private';
  diaryName?: string;
  /** The other diaries the file says the entry was shown in (ADR 0027), by name: the import shows it there again. */
  alsoIn?: string[];
}

export type EntryFormat = 'plain' | 'markdown';
/** An exported entry's visibility, as stored: `selected` for one shared with selected people. */
export type EntryVisibility = 'public' | 'private' | 'selected';

/**
 * The visibility an imported entry takes from what its file says: public stays public, and an entry the file says
 * was shared with selected people comes back private, since no file carries who they were. Anything else is
 * not a visibility (undefined).
 */
export function importedVisibility(value: unknown): 'public' | 'private' | undefined {
  if (value === 'public') return 'public';
  return value === 'private' || value === 'selected' ? 'private' : undefined;
}

export interface EntryData {
  date: string | Date;
  index: number;
  title?: string | null;
  timeOfDay?: string | null;
  mood?: number | null;
  feelings?: string[] | null;
  locationName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  tags: string[];
  content: string;
  format?: EntryFormat;
  visibility?: EntryVisibility;
  diaryName?: string;
  /** When a sealed time capsule opens; exports write it so the file says the entry is sealed. */
  sealedUntil?: Date | null;
  /**
   * Who wrote it, in an export of a whole shared diary (ADR 0026); files write it so they say so, and an import leaves
   * it out, since the importer writes every entry they import.
   */
  author?: string;
  /**
   * The other diaries the writer's entry is shown in besides its home `diaryName` (ADR 0027); files list them, and an
   * import shows the entry in the importer's diaries of those names.
   */
  alsoIn?: string[];
}

/** When a sealed entry opens, as the exports write it (ISO 8601 in UTC), or null for an open entry. */
export function sealedUntilText(entry: Pick<EntryData, 'sealedUntil'>): string | null {
  return entry.sealedUntil ? entry.sealedUntil.toISOString() : null;
}

export function normalizeEntryDate(date: string | Date): string {
  return date instanceof Date
    ? date.toISOString().split('T')[0]
    : String(date).split('T')[0];
}

/**
 * Oldest day first and each day in its numbered order, so importing the file into an empty journal
 * numbers the entries as before and cross-references still point at the same entries. Times are
 * written with each entry and order the day again once it is imported.
 */
export function sortEntries(entries: EntryData[]): EntryData[] {
  return [...entries].sort((a, b) => {
    const dateCompare = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return a.index - b.index;
  });
}

/** A parsed entry's mood and feelings, only when it has them. */
export function moodFields(mood: unknown, feelings: unknown): Pick<ParsedEntry, 'mood' | 'feelings'> {
  const level = normalizeMood(mood);
  const words = normalizeFeelings(feelings);
  return { ...(level && { mood: level }), ...(words.length > 0 && { feelings: words }) };
}

/**
 * Find potential duplicates between imported entries and existing entries
 */
export function findDuplicates(
  importedEntries: ParsedEntry[],
  existingEntries: EntryData[],
): { imported: ParsedEntry; existing: EntryData }[] {
  const duplicates: { imported: ParsedEntry; existing: EntryData }[] = [];

  for (const imported of importedEntries) {
    for (const existing of existingEntries) {
      const sameDate = imported.date === normalizeEntryDate(existing.date);
      const sameContent = imported.content.trim() === (existing.content || '').trim();

      if (sameDate && sameContent) {
        duplicates.push({ imported, existing });
        break;
      }
    }
  }

  return duplicates;
}

/** The other diaries a file names for an entry (ADR 0027): the distinct names, trimmed, none empty. */
export function importedAlsoIn(names: readonly unknown[]): Pick<ParsedEntry, 'alsoIn'> {
  const alsoIn = [...new Set(names.filter((name): name is string => typeof name === 'string').map((name) => name.trim()).filter(Boolean))];
  return alsoIn.length > 0 ? { alsoIn } : {};
}
