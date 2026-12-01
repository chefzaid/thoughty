import type { Entry } from '../../types';

/** Whether another member of a shared diary wrote the entry: the reader then edits it, but does not decide who reads it. */
export function isOtherMembersEntry(entry: Pick<Entry, 'author'>): boolean {
  return Boolean(entry.author && !entry.author.you && !entry.author.formerMember);
}
