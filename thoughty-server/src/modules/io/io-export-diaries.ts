import type { Entry } from '@/database/entities';

/** An exported entry with the diaries it is in: its home `diaryName`, and `alsoIn` (ADR 0027). */
export type EntryWithExportDiaries<T extends Entry> = T & { diaryName?: string; alsoIn?: string[] };

/**
 * The entries as an export names their diaries (ADR 0027): `diaryName`, the home, when the export is of all diaries;
 * `alsoIn`, every other diary the writer's own entry is in besides that home, or besides the one diary exported. The
 * entries must be read with their links (`e.extraDiaries`); `names` are the diaries the writer may name.
 */
export function withExportDiaries<T extends Entry>(
  entries: readonly T[],
  userId: number,
  diaryId: number | undefined,
  names: ReadonlyMap<number, string>,
): EntryWithExportDiaries<T>[] {
  return entries.map((entry) => {
    const besides = diaryId ?? entry.diaryId;
    const others = entry.userId === userId ? [entry.diaryId, ...(entry.extraDiaries ?? []).map((link) => link.diaryId)] : [];
    const alsoIn = others
      .filter((id): id is number => id !== null && id !== besides)
      .map((id) => names.get(id))
      .filter((name): name is string => Boolean(name));
    return {
      ...entry,
      ...(diaryId ? {} : { diaryName: entry.diaryId ? names.get(entry.diaryId) : undefined }),
      ...(alsoIn.length > 0 ? { alsoIn } : {}),
    };
  });
}
