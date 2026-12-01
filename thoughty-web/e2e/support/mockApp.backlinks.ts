import { sortEntries, type MockAppState, type MockEntry } from './mockApp.shared';
import { mockEntryAuthor, readableEntries, sharedAuthorOf } from './mockApp.routes.shared-diaries';

// The same reference syntaxes the API's entry-references.util recognises: `[[date]]`, `[[date#n]]`, `[[date#n@writer]]`
// and the legacy `entry(date)` / `entry(date--n)`. A reference without a number points at entry #1, one without a
// writer at its own entry's writer's.
const REFERENCE_PATTERNS = [
  /\[\[(\d{4}-\d{2}-\d{2})(?:#(\d+))?(?:@([a-z0-9_-]+))?\]\]/gi,
  /entry\s*\((\d{4}-\d{2}-\d{2})(?:--(\d+))?\)/gi,
];

function referencesEntry(state: MockAppState, source: MockEntry, target: MockEntry): boolean {
  const targetIndex = target.index || 1;
  const targetWriter = mockEntryAuthor(state, target);
  const sameWriter = mockEntryAuthor(state, source).id === targetWriter.id;
  return REFERENCE_PATTERNS.some((pattern) => [...source.content.matchAll(pattern)].some(
    ([, date, rawIndex, writer]) => date === target.date && (rawIndex ? Number.parseInt(rawIndex, 10) : 1) === targetIndex
      && (writer ? writer.toLowerCase() === targetWriter.username?.toLowerCase() : sameWriter),
  ));
}

/**
 * The `GET /api/entries/:id/backlinks` body: the user's other live entries, and those of the diaries shared with them,
 * that reference the entry, in journal order, across every diary and archived or not. Entries in the recycle bin are
 * not in `state.entries`, so they neither have nor give backlinks, as the API's soft delete does.
 * Returns null when the entry is not in the writer's journal (the API answers 404, also for anyone else's).
 */
export function getMockBacklinks(state: MockAppState, entryId: number) {
  const readable = readableEntries(state);
  const target = readable.find((entry) => entry.id === entryId);
  if (!target) {
    return null;
  }

  return {
    backlinks: sortEntries(readable)
      .filter((entry) => entry.id !== entryId && referencesEntry(state, entry, target))
      .map((entry) => {
        const diaryId = entry.diaryId ?? 1;
        const diary = state.diaries.find((candidate) => candidate.id === diaryId)
          ?? state.sharedDiaries.sharedWithMe.find((candidate) => candidate.id === diaryId);
        return {
          id: entry.id,
          date: entry.date,
          index: entry.index,
          title: entry.title ?? null,
          time_of_day: entry.time_of_day ?? null,
          tags: entry.tags,
          content: entry.content,
          format: entry.format || 'plain',
          visibility: entry.visibility,
          is_favorite: entry.is_favorite ?? false,
          is_archived: entry.is_archived ?? false,
          // The mock journal has no pinning, so no entry is pinned.
          is_pinned: false,
          diary_name: diary?.name,
          diary_icon: diary?.icon,
          diary_color: diary?.color ?? undefined,
          ...sharedAuthorOf(state, entry),
        };
      }),
  };
}
