import type { MockAppState, MockEntry } from './mockApp.shared';
import { sharedWithReader } from './mockApp.routes.audiences';

/** What the feed, comment and like routes of the mock API share. */
export const authorId = (entry: MockEntry, state: MockAppState) => entry.userId ?? state.user.id;

/** Whether the signed-in writer wrote the entry. */
export const isOwnEntry = (entry: MockEntry, state: MockAppState) => authorId(entry, state) === state.user.id;

/**
 * The writer's own entries: every journal read of the API (the journal, stats, books, open tasks, backlinks, reviews,
 * people, highlights, AI reads and the export) holds only these; others' show in the feed.
 */
export const ownEntries = (state: MockAppState) => state.entries.filter((entry) => isOwnEntry(entry, state));

/** The writer's own entry `id`, as the API finds one by id: anyone else's is not found. */
export const ownEntry = (state: MockAppState, id: number) => ownEntries(state).find((entry) => entry.id === id);

/** The writer's own entries on `date`, which the API numbers apart from every other writer's. */
export const ownEntriesOn = (state: MockAppState, date: string) => ownEntries(state).filter((entry) => entry.date === date);

export function likeState(baseCount: number | undefined, likedIds: number[], id: number) {
  const liked = likedIds.includes(id);
  return { liked, likeCount: (baseCount ?? 0) + (liked ? 1 : 0) };
}

export function setLiked(likedIds: number[], id: number, like: boolean) {
  return like ? [...new Set([...likedIds, id])] : likedIds.filter((candidate) => candidate !== id);
}

/**
 * Feed-visible entries the reader may reach: public ones, and those shared with selected people that are theirs or
 * name them; never one by a writer they blocked (`state.writers`).
 */
export function feedEligibleEntries(state: MockAppState) {
  return state.entries
    .filter((entry) => !state.writers.blocked.includes(authorId(entry, state)))
    .filter((entry) => entry.visibility === 'public' || sharedWithReader(entry, state))
    .filter((entry) => !entry.is_archived)
    .filter((entry) => (entry.moderationStatus || 'visible') === 'visible');
}
