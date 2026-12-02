import type { Diary } from '../../types';

/** A diary as the pickers read it: the diary tabs' fields, its lock and co-writers when known, and another's `owner`. */
export type PickableDiary = Pick<Diary, 'id' | 'name' | 'icon' | 'color'>
  & Partial<Pick<Diary, 'isLocked' | 'coWriterCount' | 'isDefault'>>
  & { readonly owner?: unknown };

/** At most this many other diaries an entry is shown in, besides its home (ADR 0027). */
export const ENTRY_EXTRA_DIARY_LIMIT = 10;

/** Whether the diary is shared: the writer's own with a co-writer, or another writer's shared with them. */
export function isSharedDiary(diary: PickableDiary): boolean {
  return (diary.coWriterCount ?? 0) > 0 || 'owner' in diary;
}

/** The diary as its name and icon say it, as the diary pickers do. */
export function diaryLabel(diary: Pick<Diary, 'icon' | 'name'>): string {
  return `${diary.icon} ${diary.name}`.trim();
}

/** What of an entry decides where else it may be shown: its home, and its own lock and seal. */
export interface ShownEntry {
  readonly diary_id?: number | null;
  readonly also_in?: readonly number[];
  readonly is_locked?: boolean;
  readonly diary_locked?: boolean;
  readonly sealed_until?: string | null;
}

/**
 * Whether the diary can take the entry (ADR 0027): never a locked diary, never from a locked home, and never a shared
 * diary for a locked or sealed entry. The server decides too; this keeps the picker honest.
 */
export function diaryTakesEntry(diary: PickableDiary, entry: ShownEntry): boolean {
  if (diary.isLocked || entry.diary_locked) return false;
  return !(isSharedDiary(diary) && (entry.is_locked || entry.sealed_until));
}
