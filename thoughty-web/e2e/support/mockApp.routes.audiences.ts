import type { components } from '../../src/generated/openapi';

import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockAppState, MockEntry } from './mockApp.shared';
import { ownEntries, ownEntry } from './mockApp.social-shared';

type ReaderList = components['schemas']['ReaderListDto'];
type EntryAudienceInput = components['schemas']['EntryAudienceInputDto'];

/**
 * Entries shared with selected people in the mock API. A list is kept per mock state (`seedReaderLists` gives a
 * spec its own), its members among `state.writers.followers`; an entry keeps its `audience` by reference, as the
 * API does. Another writer's entry shared with selected people reaches the reader when its audience names them.
 */
const listsByState = new WeakMap<MockAppState, ReaderList[]>();
let nextListId = 100;

export function readerListsOf(state: MockAppState): ReaderList[] {
  let lists = listsByState.get(state);
  if (!lists) {
    lists = [];
    listsByState.set(state, lists);
  }
  return lists;
}

/** Gives the mock writer these lists, as if they had made them. */
export function seedReaderLists(state: MockAppState, lists: ReaderList[]): void {
  listsByState.set(state, lists.map((list) => ({ ...list, members: [...list.members] })));
}

/** Who reads the reader's entry shared with selected people: those chosen, and the members of its lists. */
export function entryReaderIds(entry: MockEntry, state: MockAppState): number[] {
  if (entry.visibility !== 'selected' || !entry.audience) return [];
  const followers = new Set(state.writers.followers.map((follower) => follower.id));
  const fromLists = readerListsOf(state)
    .filter((list) => entry.audience?.listIds.includes(list.id))
    .flatMap((list) => list.members.map((member) => member.id));
  return [...new Set([...entry.audience.readerIds, ...fromLists])].filter((id) => followers.has(id)).sort((a, b) => a - b);
}

/** Whether the feed shows the entry shared with selected people to the reader: theirs, or one naming them. */
export function sharedWithReader(entry: MockEntry, state: MockAppState): boolean {
  if (entry.visibility !== 'selected') return false;
  return (entry.userId ?? state.user.id) === state.user.id || Boolean(entry.audience?.readerIds.includes(state.user.id));
}

/** What a save does to the entry's visibility and audience: a new audience, the one it has, or none. */
export function withAudience(entry: Pick<MockEntry, 'audience'> | null, visibility: MockEntry['visibility'], audience?: EntryAudienceInput) {
  return {
    visibility,
    audience: visibility === 'selected' ? (audience ?? entry?.audience) : undefined,
  };
}

const writerOf = (state: MockAppState, id: number) => {
  const follower = state.writers.followers.find((candidate) => candidate.id === id);
  return follower ? { id, username: follower.username, avatarUrl: follower.avatarUrl ?? null } : null;
};

/** `/api/reader-lists` and `GET /api/entries/:id/audience`. */
export async function handleAudienceRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const audienceMatch = /^\/api\/entries\/(\d+)\/audience$/.exec(pathname);
  if (audienceMatch && request.method() === 'GET') {
    const entry = ownEntry(state, Number(audienceMatch[1]));
    if (!entry) {
      await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
      return true;
    }
    const chosen = entry.visibility === 'selected' ? entry.audience : undefined;
    await fulfillJson(route, {
      readers: (chosen?.readerIds ?? []).flatMap((id) => writerOf(state, id) ?? []),
      lists: readerListsOf(state)
        .filter((list) => chosen?.listIds.includes(list.id))
        .map(({ id, name }) => ({ id, name })),
      readerIds: entryReaderIds(entry, state),
    });
    return true;
  }

  const lists = readerListsOf(state);
  const listMatch = /^\/api\/reader-lists(?:\/(\d+))?$/.exec(pathname);
  if (!listMatch) return false;
  const method = request.method();
  if (!listMatch[1] && method === 'GET') {
    const entryCount = (list: ReaderList) =>
      ownEntries(state).filter((entry) => entry.visibility === 'selected' && entry.audience?.listIds.includes(list.id)).length;
    await fulfillJson(route, {
      lists: [...lists].sort((a, b) => a.name.localeCompare(b.name)).map((list) => ({ ...list, entryCount: entryCount(list) })),
    });
    return true;
  }
  const listId = Number(listMatch[1]);
  const existing = lists.find((list) => list.id === listId);
  if (listMatch[1] && !existing) {
    await fulfillApiError(route, 404, 'READER_LIST_NOT_FOUND', 'List not found');
    return true;
  }
  if (method === 'DELETE' && existing) {
    listsByState.set(state, lists.filter((list) => list !== existing));
    for (const entry of ownEntries(state)) {
      if (entry.audience) entry.audience = { ...entry.audience, listIds: entry.audience.listIds.filter((id) => id !== listId) };
    }
    await fulfillJson(route, { success: true });
    return true;
  }
  if (method !== 'POST' && method !== 'PUT') return false;
  const draft = request.postDataJSON() as { name: string; memberIds: number[] };
  const name = draft.name.trim();
  if (lists.some((list) => list !== existing && list.name.toLowerCase() === name.toLowerCase())) {
    await fulfillApiError(route, 409, 'READER_LIST_NAME_TAKEN', 'You already have a list with this name');
    return true;
  }
  const members = [...new Set(draft.memberIds)].map((id) => writerOf(state, id));
  if (members.some((member) => member === null)) {
    await fulfillApiError(route, 400, 'AUDIENCE_NOT_FOLLOWER', 'Only your approved followers can be chosen');
    return true;
  }
  const saved: ReaderList = {
    id: existing?.id ?? nextListId++,
    name,
    members: members.flatMap((member) => member ?? []),
    entryCount: 0,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  listsByState.set(state, existing ? lists.map((list) => (list === existing ? saved : list)) : [...lists, saved]);
  await fulfillJson(route, saved, { status: existing ? 200 : 201 });
  return true;
}
