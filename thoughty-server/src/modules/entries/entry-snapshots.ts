import type { Entry, EntryRevision } from '@/database/entities';

const DEFAULT_MAX_PINNED_ENTRIES = 3;

/** The writer's pinned-entry limit from their `maxPinnedEntries` setting: 3 by default, at most 20. */
export function resolveMaxPinnedEntries(setting?: string | null): number {
  const parsedLimit = Number.parseInt(setting ?? '', 10);

  if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
    return DEFAULT_MAX_PINNED_ENTRIES;
  }

  return Math.min(parsedLimit, 20);
}

/**
 * The entry as it is now, to keep in its history before `editorId` changes it: its writer, or in a shared diary
 * any of its members (ADR 0026).
 */
export function entryRevisionSnapshot(entry: Entry, editorId: number): Partial<EntryRevision> {
  return {
    entryId: entry.id,
    userId: entry.userId,
    content: entry.content,
    title: entry.title,
    timeOfDay: entry.timeOfDay,
    mood: entry.mood,
    feelings: entry.feelings ?? [],
    tags: entry.tags,
    date: entry.date,
    format: entry.format,
    visibility: entry.visibility,
    editedBy: editorId,
  };
}
