import type { Diary, Entry } from '../../types';

/** Whether another member of a shared diary wrote the entry: the reader then edits it, but does not decide who reads it. */
export function isOtherMembersEntry(entry: Pick<Entry, 'author'>): boolean {
  return Boolean(entry.author && !entry.author.you && !entry.author.formerMember);
}

/** A diary as far as who owns it goes: one shared with the reader by another writer names its `owner`. */
export type DiaryOwnership = Pick<Diary, 'id'> & { readonly owner?: unknown };

/**
 * Whether the entry is the reader's own: they wrote it, or a co-writer who left a diary the reader owns left it there.
 * Only these reach the reader's AI, their own model included (ADR 0026: AI on an entry is its author's). An entry a
 * former member left in a diary shared with the reader is its owner's, as is one in a diary not among `diaries`.
 */
export function isReadersOwnEntry(entry: Pick<Entry, 'author' | 'diary_id'>, diaries: readonly DiaryOwnership[]): boolean {
  const { author } = entry;
  if (!author) return true;
  if (!author.formerMember) return author.you;
  const diary = diaries.find((candidate) => candidate.id === entry.diary_id);
  return Boolean(diary) && !diary?.owner;
}
