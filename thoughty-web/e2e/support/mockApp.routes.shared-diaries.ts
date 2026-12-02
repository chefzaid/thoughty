import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockAppState, MockEntry, MockEntryRevision } from './mockApp.shared';
import { mockLimit } from './mockApp.app-settings';

type Schemas = components['schemas'];
type Writer = Schemas['DiaryWriterDto'];

/** The most writers a shared diary holds, its owner and pending invites included (`SHARED_DIARY_MEMBER_LIMIT`). */

/**
 * Shared diaries in the mock API (ADR 0026): the diaries other writers shared with the reader, the members of each
 * diary the reader owns or writes in (by diary id), and the invites waiting for the reader.
 */
export interface MockSharedDiariesState {
  sharedWithMe: Schemas['SharedDiaryDto'][];
  members: Record<number, Schemas['DiaryMemberDto'][]>;
  invites: Schemas['DiaryInviteDto'][];
}

export function createMockSharedDiariesState(given: Partial<MockSharedDiariesState> = {}): MockSharedDiariesState {
  return { sharedWithMe: given.sharedWithMe ?? [], members: given.members ?? {}, invites: given.invites ?? [] };
}

const writerOf = (entry: MockEntry, state: MockAppState) => entry.userId ?? state.user.id;
const activeCoWriters = (state: MockAppState, diaryId: number) =>
  (state.sharedDiaries.members[diaryId] ?? []).filter((member) => member.role === 'coWriter' && member.status === 'active');

/** Whether the diary is shared with the reader: one they write in for another writer, or theirs with a co-writer. */
export function isSharedWithReader(state: MockAppState, diaryId: number | null | undefined): boolean {
  if (!diaryId) return false;
  return state.sharedDiaries.sharedWithMe.some((diary) => diary.id === diaryId) || activeCoWriters(state, diaryId).length > 0;
}

/** Another member's entry in a diary shared with the reader, which they may edit, archive and delete. */
export function isMemberEntry(state: MockAppState, entry: MockEntry): boolean {
  return writerOf(entry, state) !== state.user.id && isSharedWithReader(state, entry.diaryId) && !entry.isLocked && !entry.capsule;
}

/**
 * The entries a journal-wide read holds for the reader, as `SharedDiaryAccessService.readScope` answers it: their own,
 * and the other members' entries they may reach in the diaries shared with them (all of them, or only `diaryId`'s).
 */
export function readableEntries(state: MockAppState, diaryId?: number | null): MockEntry[] {
  return state.entries.filter((entry) =>
    writerOf(entry, state) === state.user.id || (isMemberEntry(state, entry) && (!diaryId || entry.diaryId === diaryId))
    || (linkedDiaryOf(state, entry) !== null && (!diaryId || entry.alsoIn?.includes(diaryId))));
}

/**
 * The diary shared with the reader that another member's entry is shown in by its writer, its home not being one the
 * reader reaches (ADR 0027): the reader reads it there only. Null for any other entry, or a locked or sealed one.
 */
export function linkedDiaryOf(state: MockAppState, entry: MockEntry): number | null {
  if (writerOf(entry, state) === state.user.id || isSharedWithReader(state, entry.diaryId) || entry.isLocked || entry.capsule) return null;
  return entry.alsoIn?.find((diaryId) => isSharedWithReader(state, diaryId)) ?? null;
}

/** The entry's writer, when it is in a diary shared with the reader: lists, links and backlinks name them there. */
export function sharedAuthorOf(state: MockAppState, entry: MockEntry): { author?: Schemas['EntryAuthorDto'] } {
  return isSharedWithReader(state, entry.diaryId) ? { author: mockEntryAuthor(state, entry) } : {};
}

/** The entry as it was, kept in its history before the reader changes it, with them as its editor. */
export function revisionBefore(state: MockAppState, entry: MockEntry): MockEntryRevision {
  return {
    id: Date.now(),
    entryId: entry.id,
    content: entry.content,
    title: entry.title ?? null,
    timeOfDay: entry.time_of_day ?? null,
    mood: entry.mood ?? null,
    feelings: entry.feelings ?? [],
    tags: entry.tags,
    date: entry.date,
    visibility: entry.visibility,
    format: entry.format || 'plain',
    createdAt: new Date().toISOString(),
    editedBy: { id: state.user.id, username: state.user.username, avatarUrl: null },
  };
}

/** The diaries list's count of co-writers, which the API adds to each of the writer's own diaries. */
export function withCoWriterCounts(state: MockAppState): Schemas['DiaryResponseDto'][] {
  return state.diaries.map((diary) => ({ ...diary, coWriterCount: activeCoWriters(state, diary.id).length }));
}

/** Who wrote an entry of a shared diary, as the list answers it there. */
export function mockEntryAuthor(state: MockAppState, entry: MockEntry): Schemas['EntryAuthorDto'] {
  const id = writerOf(entry, state);
  const you = id === state.user.id;
  return {
    id,
    username: you ? state.user.username : entry.authorUsername ?? `user${id}`,
    avatarUrl: you ? null : entry.authorAvatarUrl ?? null,
    you,
    formerMember: false,
  };
}

/** A shared diary's writers in Stats, most entries first, as `StatsWritersService` answers them. */
export function mockStatsWriters(state: MockAppState, entries: readonly MockEntry[]): Schemas['StatsWriterDto'][] {
  const writers = new Map<number, Schemas['StatsWriterDto']>();
  for (const entry of entries) {
    const author = mockEntryAuthor(state, entry);
    const writer = writers.get(author.id ?? 0) ?? { ...author, entries: 0, words: 0 };
    const words = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;
    writers.set(author.id ?? 0, { ...writer, entries: writer.entries + 1, words: writer.words + words });
  }
  return [...writers.values()].sort((a, b) => b.entries - a.entries || String(a.username).localeCompare(String(b.username)));
}

const writerById = (state: MockAppState, id: number): Writer | null => {
  const follower = state.writers.followers.find((candidate) => candidate.id === id);
  // Only a writer who follows the reader and whom they follow may be invited
  return follower && state.followedUserIds.includes(id)
    ? { id, username: follower.username, avatarUrl: follower.avatarUrl ?? null }
    : null;
};

function membersResponse(state: MockAppState, diaryId: number, isOwner: boolean): Schemas['DiaryMembersResponseDto'] {
  return { members: state.sharedDiaries.members[diaryId] ?? [], isOwner, limit: mockLimit(state, 'sharedDiaryMembers') };
}

/** `PUT`, `DELETE /api/diaries/{diaryId}/members/{userId}`: the owner invites a mutual follower, or removes a member. */
async function changeMember({ route, request, state }: RouteContext, diaryId: number, userId: number) {
  if (!state.diaries.some((diary) => diary.id === diaryId)) {
    const shared = state.sharedDiaries.sharedWithMe.some((diary) => diary.id === diaryId);
    await (shared
      ? fulfillApiError(route, 403, 'SHARED_DIARY_OWNER_ONLY', 'Only the owner of this diary can do this')
      : fulfillApiError(route, 404, 'DIARY_NOT_FOUND', 'Diary not found'));
    return;
  }
  const members = state.sharedDiaries.members[diaryId] ?? [];
  if (request.method() === 'DELETE') {
    state.sharedDiaries.members[diaryId] = members.filter((member) => member.writer.id !== userId);
    // What they wrote stays in the diary, as the owner's
    state.entries = state.entries.map((entry) => (entry.diaryId === diaryId && writerOf(entry, state) === userId
      ? { ...entry, userId: state.user.id, visibility: 'private' }
      : entry));
    await fulfillJson(route, membersResponse(state, diaryId, true));
    return;
  }
  const writer = writerById(state, userId);
  if (!writer) {
    await fulfillApiError(route, 404, 'USER_NOT_FOUND', 'User not found');
    return;
  }
  if (members.some((member) => member.writer.id === userId)) {
    await fulfillApiError(route, 409, 'SHARED_DIARY_ALREADY_MEMBER', 'This writer is already in this diary or invited to it');
    return;
  }
  const now = new Date().toISOString();
  const owner = members.length > 0 ? [] : [{
    writer: { id: state.user.id, username: state.user.username, avatarUrl: null }, role: 'owner' as const, status: 'active' as const, invitedAt: now, joinedAt: now,
  }];
  state.sharedDiaries.members[diaryId] = [...owner, ...members, { writer, role: 'coWriter', status: 'invited', invitedAt: now, joinedAt: null }];
  await fulfillJson(route, membersResponse(state, diaryId, true));
}

/** `DELETE /api/diaries/{diaryId}/membership`: the reader leaves a diary shared with them; what they wrote stays in it. */
async function leave({ route, state }: RouteContext, diaryId: number) {
  const diary = state.sharedDiaries.sharedWithMe.find((candidate) => candidate.id === diaryId);
  if (!diary) {
    await fulfillApiError(route, 404, 'DIARY_NOT_FOUND', 'Diary not found');
    return;
  }
  state.sharedDiaries.sharedWithMe = state.sharedDiaries.sharedWithMe.filter((candidate) => candidate !== diary);
  state.entries = state.entries.map((entry) => (entry.diaryId === diaryId && writerOf(entry, state) === state.user.id
    ? { ...entry, userId: diary.owner.id, authorUsername: diary.owner.username, visibility: 'private' }
    : entry));
  await fulfillJson(route, { success: true });
}

/** `POST /api/diary-invites/{diaryId}/accept`, `DELETE /api/diary-invites/{diaryId}`. */
async function answerInvite({ route, request, state }: RouteContext, diaryId: number) {
  const invite = state.sharedDiaries.invites.find((candidate) => candidate.diary.id === diaryId);
  if (!invite) {
    await fulfillApiError(route, 404, 'SHARED_DIARY_INVITE_NOT_FOUND', 'Invite not found');
    return;
  }
  state.sharedDiaries.invites = state.sharedDiaries.invites.filter((candidate) => candidate !== invite);
  state.notifications = state.notifications.filter((notification) => notification.id !== `diaryInvite:${diaryId}`);
  if (request.method() === 'DELETE') {
    await fulfillJson(route, { success: true });
    return;
  }
  const now = new Date().toISOString();
  const diary: Schemas['SharedDiaryDto'] = {
    ...invite.diary, userId: invite.owner.id, visibility: 'private', isDefault: false, position: 0, goalType: null, goalTarget: null,
    defaultTemplateId: null, isLocked: false, aiMode: 'on', createdAt: invite.invitedAt, coWriterCount: 1, owner: invite.owner, joinedAt: now,
  };
  state.sharedDiaries.sharedWithMe.push(diary);
  await fulfillJson(route, diary);
}

/**
 * Another member's entry in a shared diary: edited, archived and deleted like the reader's own (the generic entry
 * routes do that once this lets the request through), but only its writer changes who reads it.
 */
async function guardMemberEntry({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const match = /^\/api\/entries\/(\d+)(\/visibility)?$/.exec(pathname);
  const entry = match && state.entries.find((candidate) => candidate.id === Number(match[1]));
  if (!entry || !isMemberEntry(state, entry) || !match?.[2] || request.method() === 'GET') return false;
  await fulfillApiError(route, 403, 'SHARED_DIARY_AUTHOR_ONLY', 'Only the writer of this entry can do this');
  return true;
}

/** Shared diaries' routes in the mock API, and who may change another member's entry. */
export async function handleSharedDiaryRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const method = request.method();
  if (await guardMemberEntry(context)) return true;
  if (pathname === '/api/diaries/shared' && method === 'GET') {
    await fulfillJson(route, state.sharedDiaries.sharedWithMe);
    return true;
  }
  if (pathname === '/api/diary-invites' && method === 'GET') {
    await fulfillJson(route, { invites: state.sharedDiaries.invites });
    return true;
  }
  const invite = /^\/api\/diary-invites\/(\d+)(\/accept)?$/.exec(pathname);
  if (invite && ((invite[2] && method === 'POST') || (!invite[2] && method === 'DELETE'))) {
    await answerInvite(context, Number(invite[1]));
    return true;
  }
  const members = /^\/api\/diaries\/(\d+)\/(?:members(?:\/(\d+))?|(membership))$/.exec(pathname);
  if (!members) return false;
  const diaryId = Number(members[1]);
  if (members[3] && method === 'DELETE') {
    await leave(context, diaryId);
    return true;
  }
  if (members[2] && (method === 'PUT' || method === 'DELETE')) {
    await changeMember(context, diaryId, Number(members[2]));
    return true;
  }
  if (!members[2] && !members[3] && method === 'GET') {
    const isOwner = state.diaries.some((diary) => diary.id === diaryId);
    const shared = state.sharedDiaries.sharedWithMe.some((diary) => diary.id === diaryId);
    await (isOwner || shared
      ? fulfillJson(route, membersResponse(state, diaryId, isOwner))
      : fulfillApiError(route, 404, 'DIARY_NOT_FOUND', 'Diary not found'));
    return true;
  }
  return false;
}
