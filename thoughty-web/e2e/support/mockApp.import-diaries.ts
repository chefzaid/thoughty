import { mockDiary } from './mockApp.diaries';
import { diaryOf, ENTRY_EXTRA_DIARY_LIMIT, refusal } from './mockApp.routes.entry-diaries';
import type { MockAppState, MockEntry } from './mockApp.shared';

const nameKey = (name: string) => name.trim().toLowerCase();

/** What an import did with the other diaries its file named for each entry (ADR 0027), as `ImportResponseDto` says. */
export interface MockImportedLinks {
  alsoInLinkedCount: number;
  alsoInSkippedCount: number;
  createdDiaries: string[];
}

/** The other diaries an exported entry is in, by name, as the API's export names them (`alsoIn`). */
export function exportedAlsoIn(state: MockAppState, entry: MockEntry): string[] {
  return (entry.alsoIn ?? []).map((id) => diaryOf(state, id)?.name).filter((name): name is string => Boolean(name));
}

/**
 * Shows the imported entries in the diaries their file named, as `ImportDiaryLinksService` does: each name is the
 * writer's diary of that name, then one shared with them, else a private diary created for it; a link to the entry's
 * home, one the rules refuse, or past the limit is counted as skipped.
 */
export function linkImportedEntries(state: MockAppState, imported: ReadonlyArray<{ entry: MockEntry; names: readonly string[] }>): MockImportedLinks {
  const summary: MockImportedLinks = { alsoInLinkedCount: 0, alsoInSkippedCount: 0, createdDiaries: [] };
  const idOf = (name: string): number => {
    const found = [...state.diaries, ...state.sharedDiaries.sharedWithMe].find((diary) => nameKey(diary.name) === nameKey(name));
    if (found) return found.id;
    const created = mockDiary({ id: Math.max(0, ...state.diaries.map((diary) => diary.id)) + 1, name: name.trim(), position: state.diaries.length });
    state.diaries.push(created);
    summary.createdDiaries.push(created.name);
    return created.id;
  };
  for (const { entry, names } of imported) {
    for (const diaryId of new Set(names.map(idOf))) {
      const shown = entry.alsoIn ?? [];
      if (diaryId === entry.diaryId || refusal(state, entry, diaryId) !== null || shown.length >= ENTRY_EXTRA_DIARY_LIMIT) {
        summary.alsoInSkippedCount++;
        continue;
      }
      entry.alsoIn = [...shown, diaryId];
      summary.alsoInLinkedCount++;
    }
  }
  return summary;
}
