import { ConflictException } from '@nestjs/common';
import type { Diary } from '@/database/entities';
import type { DiariesService } from './diaries.service';

/** A diary name as diaries are told apart: ignoring case and surrounding spaces, as the unique index does. */
export function diaryNameKey(name: string): string {
  return name.trim().toLowerCase();
}

/** The diaries named by an import, by name key, and the names of those it created. */
export interface NamedDiaries {
  readonly ids: Map<string, number>;
  readonly created: string[];
}

/**
 * Matches names to the writer's diaries and creates a private diary for each name none matches, as imports do.
 * `load` lists the diaries a name may match, in order of preference (the first of a name wins); a diary a parallel
 * request created first is loaded again rather than created twice.
 */
export async function findOrCreateDiaries(
  userId: number,
  names: Iterable<string>,
  load: () => Promise<Pick<Diary, 'id' | 'name'>[]>,
  diaries: Pick<DiariesService, 'create'>,
): Promise<NamedDiaries> {
  const wanted = new Map<string, string>();
  for (const name of names) {
    const trimmed = name.trim();
    if (trimmed && !wanted.has(diaryNameKey(trimmed))) wanted.set(diaryNameKey(trimmed), trimmed);
  }
  const ids = new Map<string, number>();
  const created: string[] = [];
  if (wanted.size === 0) {
    return { ids, created };
  }

  const loadDiaries = async () => {
    for (const diary of await load()) {
      if (!ids.has(diaryNameKey(diary.name))) ids.set(diaryNameKey(diary.name), Number(diary.id));
    }
  };
  await loadDiaries();

  for (const [key, name] of wanted) {
    if (ids.has(key)) {
      continue;
    }
    try {
      const diary = await diaries.create(userId, { name, visibility: 'private' });
      ids.set(key, diary.id);
      created.push(diary.name);
    } catch (error) {
      if (!(error instanceof ConflictException)) {
        throw error;
      }
      // A parallel request created it first
      await loadDiaries();
    }
  }
  return { ids, created };
}
