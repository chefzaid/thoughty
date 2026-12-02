import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { isSharedWithReader, linkedDiaryOf, mockEntryAuthor } from './mockApp.routes.shared-diaries';
import { moveToTrash, type MockAppState, type MockEntry } from './mockApp.shared';
import { isOwnEntry } from './mockApp.social-shared';

type Schemas = components['schemas'];

/** At most this many other diaries an entry is shown in (`ENTRY_EXTRA_DIARY_LIMIT`). */
export const ENTRY_EXTRA_DIARY_LIMIT = 10;

export const diaryOf = (state: MockAppState, id: number | null | undefined) =>
  state.diaries.find((diary) => diary.id === id) ?? state.sharedDiaries.sharedWithMe.find((diary) => diary.id === id);

/** Whether the entry is in the diary, homed or shown there while neither is locked, as `entryInDiarySql` reads it. */
export function isInMockDiary(state: MockAppState, entry: MockEntry, diaryId: number): boolean {
  if ((entry.diaryId ?? 1) === diaryId) return true;
  return Boolean(entry.alsoIn?.includes(diaryId) && !diaryOf(state, entry.diaryId ?? 1)?.isLocked && !diaryOf(state, diaryId)?.isLocked);
}

/** The other diaries a new entry is shown in, its home left out. */
export function mockAlsoIn(entry: MockEntry, diaryIds: number[] | undefined): number[] {
  return [...new Set(diaryIds ?? [])].filter((id) => id !== entry.diaryId);
}

/** Another member's entry its writer shows in a diary shared with the reader: answered as in that diary, read only. */
export function linkedEntryResponse(state: MockAppState, entry: MockEntry): Partial<Schemas['EntryResponseDto']> {
  const via = linkedDiaryOf(state, entry);
  if (via === null) return {};
  const diary = diaryOf(state, via);
  return {
    author: mockEntryAuthor(state, entry),
    location: null,
    reread_on: null,
    diary_id: via,
    diary_name: diary?.name,
    diary_icon: diary?.icon,
    diary_color: diary?.color ?? undefined,
    linked: true,
  };
}

/** Why the entry may not be shown in the diary, as `EntryDiariesService` refuses it; null when it may. */
export function refusal(state: MockAppState, entry: MockEntry, diaryId: number): Schemas['ApiErrorCode'] | null {
  const target = diaryOf(state, diaryId);
  if (!target) return 'DIARY_NOT_FOUND';
  if (target.isLocked || diaryOf(state, entry.diaryId ?? 1)?.isLocked) return 'ENTRY_DIARIES_LOCKED';
  return isSharedWithReader(state, diaryId) && (entry.isLocked || entry.capsule) ? 'ENTRY_DIARIES_LOCKED' : null;
}

/**
 * An entry in several diaries in the mock API (ADR 0027): `PUT /api/entries/{id}/diaries`, `POST /api/entries/bulk/diaries`,
 * `GET /api/diaries/{id}/deletion` and the writer's choices on `DELETE /api/diaries/{id}` (`onlyHere`, `alsoElsewhere`),
 * which then deletes the diary as `handleDiaryRoutes` does.
 */
export async function handleEntryDiaryRoutes({ route, request, pathname, searchParams, state }: RouteContext): Promise<boolean> {
  const one = /^\/api\/entries\/(\d+)\/diaries$/.exec(pathname);
  if (one && request.method() === 'PUT') {
    const entry = state.entries.find((candidate) => candidate.id === Number(one[1]));
    if (!entry || !isOwnEntry(entry, state)) {
      await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
      return true;
    }
    const wanted = mockAlsoIn(entry, (request.postDataJSON() as Schemas['SetEntryDiariesDto']).diaryIds);
    const refused = wanted.filter((id) => !entry.alsoIn?.includes(id)).map((id) => refusal(state, entry, id)).find(Boolean);
    if (wanted.length > ENTRY_EXTRA_DIARY_LIMIT || refused) {
      await fulfillApiError(route, refused === 'DIARY_NOT_FOUND' ? 404 : wanted.length > ENTRY_EXTRA_DIARY_LIMIT ? 400 : 409, refused ?? 'ENTRY_DIARIES_LIMIT', 'Refused');
      return true;
    }
    entry.alsoIn = wanted;
    await fulfillJson(route, { diaryIds: [...wanted].sort((a, b) => a - b) } satisfies Schemas['EntryDiariesResponseDto']);
    return true;
  }

  if (pathname === '/api/entries/bulk/diaries' && request.method() === 'POST') {
    const { ids, diaryId, action } = request.postDataJSON() as Schemas['BulkEntryDiariesDto'];
    const entries = state.entries.filter((entry) => ids.includes(entry.id) && isOwnEntry(entry, state));
    const changed = entries.filter((entry) => (action === 'remove'
      ? entry.alsoIn?.includes(diaryId)
      : entry.diaryId !== diaryId && !entry.alsoIn?.includes(diaryId) && refusal(state, entry, diaryId) === null));
    for (const entry of changed) {
      entry.alsoIn = action === 'remove' ? entry.alsoIn?.filter((id) => id !== diaryId) : [...(entry.alsoIn ?? []), diaryId];
    }
    await fulfillJson(route, { success: true, affectedCount: changed.length, skippedCount: entries.length - changed.length });
    return true;
  }

  const diaryMatch = /^\/api\/diaries\/(\d+)(\/deletion)?$/.exec(pathname);
  if (!diaryMatch || !state.diaries.some((diary) => diary.id === Number(diaryMatch[1]))) return false;
  const diaryId = Number(diaryMatch[1]);
  const own = state.entries.filter((entry) => isOwnEntry(entry, state));
  const homedHere = own.filter((entry) => (entry.diaryId ?? 1) === diaryId);
  const onlyHere = homedHere.filter((entry) => !entry.alsoIn?.length);
  const elsewhere = [...homedHere.filter((entry) => entry.alsoIn?.length), ...own.filter((entry) => entry.alsoIn?.includes(diaryId))];
  if (diaryMatch[2] && request.method() === 'GET') {
    await fulfillJson(route, { onlyHere: onlyHere.length, alsoElsewhere: elsewhere.length });
    return true;
  }
  if (diaryMatch[2] || request.method() !== 'DELETE') return false;
  const onlyHereChoice = searchParams.get('onlyHere');
  const choice = searchParams.get('alsoElsewhere');
  const answered = (onlyHere.length === 0 || onlyHereChoice === 'move' || onlyHereChoice === 'bin')
    && (elsewhere.length === 0 || choice === 'keep' || choice === 'delete');
  if (!answered) {
    await fulfillApiError(route, 409, 'DIARY_DELETE_CHOICE_REQUIRED', 'Choose');
    return true;
  }
  const defaultId = state.diaries.find((diary) => diary.isDefault)?.id ?? 1;
  for (const entry of elsewhere) {
    if ((entry.diaryId ?? 1) === diaryId) {
      // Kept: the first of its other diaries that is the writer's own, else the default diary
      const home = choice === 'keep' ? state.diaries.find((diary) => entry.alsoIn?.includes(diary.id) && !diary.isLocked)?.id : undefined;
      entry.diaryId = home ?? defaultId;
    }
    entry.alsoIn = entry.alsoIn?.filter((id) => id !== diaryId && id !== entry.diaryId);
  }
  // Those still homed here then move to the default diary with the diary's recycle bin, as `handleDiaryRoutes` does
  const binned = [...(onlyHereChoice === 'bin' ? onlyHere : []), ...(choice === 'delete' ? elsewhere : [])];
  if (binned.length > 0) moveToTrash(state, (entry) => binned.includes(entry));
  return false;
}
