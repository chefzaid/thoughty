import { isMemberEntry, readableEntries, revisionBefore } from './mockApp.routes.shared-diaries';
import {
  moveToTrash,
  sortEntries,
  unique,
  type MockAppState,
  type MockEntry,
} from './mockApp.shared';
import { withAudience } from './mockApp.routes.audiences';
import { isOwnEntry, ownEntriesOn } from './mockApp.social-shared';
import { fulfillApiError, fulfillJson, mockLocation, readQueryFlag, toEntryMutationResponse, toRevisionResponse, type RouteContext } from './mockApp.route-utils';
import type { components } from '../../src/generated/openapi';
import { matchMockSearch, type MockSearchResult } from './mockApp.search';
import { isInMockDiary, mockAlsoIn } from './mockApp.routes.entry-diaries';
import { getMockBacklinks } from './mockApp.backlinks';
import { mockEraContains } from './mockApp.routes.life-eras';
import { addMockMentionedPeople, mockMentions } from './mockApp.routes.people';
import { isMockSealed, mockSeal } from './mockApp.routes.time-capsules';
import { placeInlineImages } from './mockApp.routes.attachments';
import { handleEntryListRoute } from './mockApp.routes.entry-list';

const TASK_LINE = /^((?:[\t ]*>)*[\t ]*(?:[*+-]|\d{1,9}[.)])[\t ]+\[)([ xX])(\](?:[\t \r]|$)[^\n]*)$/;

const withoutTicks = (content: string): string => content
  .split('\n')
  .map((line) => line.replace(TASK_LINE, '$1 $3'))
  .join('\n');

function getAutoTagLimit(state: MockAppState): number {
  return Number.parseInt(String(state.config.autoTagMaxTags ?? '0'), 10);
}

/** The tags an entry saves with, auto-tagged as `EntryTaggingService` does: never in a diary off, asking or on the writer's own model. */
function resolveTags(state: MockAppState, tags: string[], diaryId: number | null | undefined): string[] {
  const autoTagLimit = getAutoTagLimit(state);
  const aiMode = state.diaries.find((diary) => diary.id === diaryId)?.aiMode ?? 'on';
  if (tags.length === 0 && autoTagLimit > 0 && aiMode === 'on') {
    return ['focus', 'reflection'].slice(0, autoTagLimit);
  }
  return tags;
}

export function getFilteredEntries(
  state: MockAppState,
  searchParams: URLSearchParams,
): { filtered: MockEntry[]; searchResults: Map<number, MockSearchResult> | null; leadOf: (entry: MockEntry) => number } {
  // Like `EntryListService`, the writer's own entries, and those of the diaries shared with them (or the one read)
  let filtered = sortEntries(readableEntries(state, Number(searchParams.get('diaryId')) || null));
  const search = (searchParams.get('search') || '').trim();
  const sort = searchParams.get('sort') || 'relevance';
  const tags = (searchParams.get('tags') || '').split(',').filter(Boolean);
  const date = searchParams.get('date') || '';
  const visibility = searchParams.get('visibility') || '';
  const favorites = readQueryFlag(searchParams, 'favorites', false);
  // Left out (as the web does for All), every entry matches, as `applyEntryListFilters` adds no condition
  const archiveStatus = searchParams.get('archiveStatus') || 'all';
  const diaryId = searchParams.get('diaryId');
  const mood = searchParams.get('mood') || '';
  const eraId = searchParams.get('eraId');
  const personId = searchParams.get('personId');
  const semanticIds = searchParams.get('ids')
    ?.split(',')
    .map((id) => Number(id)) ?? null;

  // Like the API, a sealed time capsule matches nothing about its words, tags, mood or people
  if (search || tags.length > 0 || mood || personId) {
    filtered = filtered.filter((entry) => !isMockSealed(entry));
  }
  let searchResults: Map<number, MockSearchResult> | null = null;
  if (search) {
    const results = new Map<number, MockSearchResult>();
    for (const entry of filtered) {
      const result = matchMockSearch(entry, search);
      if (result) results.set(entry.id, result);
    }
    searchResults = results;
    filtered = filtered.filter((entry) => results.has(entry.id));
    if (sort === 'relevance') {
      // Array sort is stable, so equal scores keep date order.
      filtered.sort((left, right) => results.get(right.id)!.score - results.get(left.id)!.score);
    }
  }
  if (tags.length > 0) {
    filtered = filtered.filter((entry) => tags.every((tag) => entry.tags.includes(tag)));
  }
  if (date) {
    filtered = filtered.filter((entry) => entry.date === date);
  }
  if (visibility) {
    filtered = filtered.filter((entry) => entry.visibility === visibility);
  }
  if (favorites) {
    filtered = filtered.filter((entry) => entry.is_favorite);
  }
  if (archiveStatus === 'active') {
    filtered = filtered.filter((entry) => !entry.is_archived);
  }
  if (archiveStatus === 'archived') {
    filtered = filtered.filter((entry) => entry.is_archived);
  }
  if (diaryId) {
    filtered = filtered.filter((entry) => isInMockDiary(state, entry, Number(diaryId)));
  }
  if (mood === 'any') {
    filtered = filtered.filter((entry) => entry.mood != null);
  } else if (mood === 'none') {
    filtered = filtered.filter((entry) => entry.mood == null);
  } else if (mood) {
    const levels = mood.split(',').map(Number);
    filtered = filtered.filter((entry) => entry.mood != null && levels.includes(entry.mood));
  }
  if (eraId) {
    const era = state.lifeEras.find((candidate) => String(candidate.id) === eraId);
    filtered = era ? filtered.filter((entry) => mockEraContains(era, entry.date)) : [];
  }
  if (personId) {
    const person = state.people.find((candidate) => String(candidate.id) === personId);
    filtered = person ? filtered.filter((entry) => mockMentions(entry, person)) : [];
  }
  if (semanticIds) {
    const semanticRank = new Map(semanticIds.map((id, index) => [id, index]));
    filtered = filtered
      .filter((entry) => semanticRank.has(entry.id))
      .sort((left, right) => semanticRank.get(left.id)! - semanticRank.get(right.id)!);
  }

  // The list's first sort value, as the API's cursors hold it: the place among a meaning search's IDs, the
  // negated score of a search by relevance, else 0 for a pinned entry and 1 for the others
  const semanticPlace = new Map((semanticIds ?? []).map((id, index) => [id, index + 1]));
  const leadOf = (entry: MockEntry): number => {
    if (semanticIds) return semanticPlace.get(entry.id) ?? 0;
    if (searchResults && sort === 'relevance') return -(searchResults.get(entry.id)?.score ?? 0);
    return entry.is_pinned ? 0 : 1;
  };

  return { filtered, searchResults, leadOf };
}

async function handleEntriesCollectionRoute({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/entries' || request.method() !== 'POST') {
    return false;
  }

  const payload = request.postDataJSON() as {
    text: string;
    title?: string | null;
    timeOfDay?: string | null;
    mood?: number | null;
    feelings?: string[];
    location?: components['schemas']['EntryLocationDto'] | null;
    tags: string[];
    date: string;
    visibility?: MockEntry['visibility'] | null;
    audience?: MockEntry['audience'];
    format?: 'plain' | 'markdown';
    diaryId?: number | null;
    alsoInDiaryIds?: number[];
    seal?: { opensOn: string; openHour?: number };
  };
  const sameDayEntries = ownEntriesOn(state, payload.date);
  const newEntry: MockEntry = {
    id: state.nextEntryId++,
    date: payload.date,
    index: sameDayEntries.length + 1,
    title: payload.title?.trim() || null,
    time_of_day: payload.timeOfDay || null,
    mood: payload.mood ?? null,
    feelings: payload.feelings ?? [],
    location: mockLocation(payload.location),
    content: payload.text,
    tags: resolveTags(state, payload.tags, payload.diaryId ?? state.diaries.find((diary) => diary.isDefault)?.id ?? 1),
    ...withAudience(null, payload.visibility || 'private', payload.audience),
    format: payload.format || 'plain',
    // Without a diary the API writes to the default one, as quick capture relies on
    diaryId: payload.diaryId ?? state.diaries.find((diary) => diary.isDefault)?.id ?? 1,
    ...mockSeal(payload.seal),
  };
  newEntry.alsoIn = mockAlsoIn(newEntry, payload.alsoInDiaryIds);
  placeInlineImages(state, newEntry);
  state.entries.push(newEntry);
  state.entries = sortEntries(state.entries);
  addMockMentionedPeople(state.people, newEntry.content);

  await fulfillJson(route, { success: true, entryId: newEntry.id });
  return true;
}

async function handleEntryMutationRoutes({ route, request, pathname, searchParams, state }: RouteContext): Promise<boolean> {
  // The API changes an entry found by id among the writer's own, and other members' in a diary shared with them,
  // only: anyone else's is not found
  const byId = /^\/api\/entries\/(\d+)(?:\/(?:tasks|favorite|visibility|archive))?$/.exec(pathname);
  if (byId && request.method() !== 'GET'
    && state.entries.some((entry) => entry.id === Number(byId[1]) && !isOwnEntry(entry, state) && !isMemberEntry(state, entry))) {
    await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
    return true;
  }
  if (pathname === '/api/entries/all' && request.method() === 'DELETE') {
    const diaryId = searchParams.get('diaryId');
    state.lastDeleteAllRequestUrl = new URL(request.url());
    const deletedCount = moveToTrash(state, (entry) => !diaryId || String(entry.diaryId ?? 1) === diaryId);
    await fulfillJson(route, { success: true, deletedCount });
    return true;
  }

  if (pathname === '/api/entries/reorder' && request.method() === 'PATCH') {
    const payload = request.postDataJSON() as { date: string; orderedIds: number[] };
    state.lastReorderPayload = payload;
    // The listed entries trade the indexes they hold, so the rest of the day keeps its numbers.
    const dayEntries = ownEntriesOn(state, payload.date);
    const listed = [...new Set(payload.orderedIds)].filter((id) => dayEntries.some((entry) => entry.id === id));
    const indexes = listed
      .map((id) => dayEntries.find((entry) => entry.id === id)!.index)
      .sort((left, right) => left - right);
    const order = new Map(listed.map((id, position) => [id, indexes[position]!]));
    state.entries = sortEntries(state.entries.map((entry) => (
      entry.date === payload.date && order.has(entry.id)
        ? { ...entry, index: order.get(entry.id) ?? entry.index }
        : entry
    )));
    await fulfillJson(route, { success: true });
    return true;
  }

  if (pathname === '/api/entries/bulk' && request.method() === 'POST') {
    const payload = request.postDataJSON() as {
      ids: number[];
      action: 'delete' | 'visibility' | 'tags' | 'move' | 'archive' | 'rephrase';
      visibility?: MockEntry['visibility'];
      audience?: MockEntry['audience'];
      tags?: string[];
      diaryId?: number;
      isArchived?: boolean;
    };
    state.lastBulkPayload = payload;
    const selectedIds = new Set(payload.ids);

    if (payload.action === 'delete') {
      moveToTrash(state, (entry) => selectedIds.has(entry.id));
    } else {
      state.entries = state.entries.map((entry) => {
        if (!selectedIds.has(entry.id) || !isOwnEntry(entry, state)) {
          return entry;
        }

        if (payload.action === 'visibility' && payload.visibility) {
          return { ...entry, ...withAudience(entry, payload.visibility, payload.audience) };
        }
        if (payload.action === 'tags') {
          return { ...entry, tags: unique([...(entry.tags || []), ...(payload.tags || [])]) };
        }
        if (payload.action === 'move' && payload.diaryId) {
          return { ...entry, diaryId: payload.diaryId, alsoIn: entry.alsoIn?.filter((id) => id !== payload.diaryId) };
        }
        if (payload.action === 'archive') {
          return { ...entry, is_archived: payload.isArchived ?? true };
        }

        return entry;
      });
    }

    state.entries = sortEntries(state.entries);
    await fulfillJson(route, { success: true, affectedCount: payload.ids.length });
    return true;
  }

  if (pathname === '/api/entries/tags' && request.method() === 'GET') {
    // The writer's own entries, and apart the other members' of the diaries shared with them
    const counts = new Map<string, { count: number; sharedCount: number }>();
    readableEntries(state).forEach((entry) => {
      const own = isOwnEntry(entry, state);
      unique(entry.tags).forEach((tag) => {
        const counted = counts.get(tag) ?? { count: 0, sharedCount: 0 };
        counts.set(tag, own ? { ...counted, count: counted.count + 1 } : { ...counted, sharedCount: counted.sharedCount + 1 });
      });
    });
    await fulfillJson(route, {
      tags: [...counts.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([tag, counted]) => ({ tag, ...counted })),
    });
    return true;
  }

  if (pathname === '/api/entries/tags' && request.method() === 'DELETE') {
    const tag = new URL(request.url()).searchParams.get('tag') ?? '';
    let affectedCount = 0;
    state.entries = state.entries.map((entry) => {
      if (!isOwnEntry(entry, state) || !entry.tags.includes(tag)) {
        return entry;
      }
      affectedCount += 1;
      return { ...entry, tags: entry.tags.filter((current) => current !== tag) };
    });
    await fulfillJson(route, { success: true, affectedCount });
    return true;
  }

  if (pathname === '/api/entries/tags/rename' && request.method() === 'PATCH') {
    const payload = request.postDataJSON() as { oldTag: string; newTag: string };
    let affectedCount = 0;
    state.entries = state.entries.map((entry) => {
      if (!isOwnEntry(entry, state) || !entry.tags.includes(payload.oldTag)) {
        return entry;
      }
      affectedCount += 1;
      return {
        ...entry,
        tags: unique(entry.tags.map((tag) => (tag === payload.oldTag ? payload.newTag : tag))),
      };
    });
    // Only the writer's own entries are renamed: a tag only other members use is not found
    if (affectedCount === 0) {
      await fulfillApiError(route, 404, 'TAG_NOT_FOUND', 'Tag not found');
      return true;
    }
    await fulfillJson(route, { success: true, affectedCount });
    return true;
  }

  const updateMatch = /^\/api\/entries\/(\d+)$/.exec(pathname);
  if (updateMatch && request.method() === 'PUT') {
    const entryId = Number(updateMatch[1]);
    const payload = request.postDataJSON() as {
      text: string;
      title?: string | null;
      timeOfDay?: string | null;
      mood?: number | null;
      feelings?: string[];
      location?: components['schemas']['EntryLocationDto'] | null;
      tags: string[];
      date: string;
      visibility: MockEntry['visibility'];
      audience?: MockEntry['audience'];
      format?: 'plain' | 'markdown';
    };

    state.entries = state.entries.map((entry) => {
      if (entry.id !== entryId) {
        return entry;
      }

      state.revisions[entryId] = [...(state.revisions[entryId] || []), revisionBefore(state, entry)];

      const updated: MockEntry = {
        ...entry,
        ...(payload.title === undefined ? {} : { title: payload.title?.trim() || null }),
        ...(payload.timeOfDay === undefined ? {} : { time_of_day: payload.timeOfDay || null }),
        ...(payload.mood === undefined ? {} : { mood: payload.mood }),
        ...(payload.feelings === undefined ? {} : { feelings: payload.feelings }),
        ...(payload.location === undefined ? {} : { location: mockLocation(payload.location) }),
        content: payload.text,
        tags: resolveTags(state, payload.tags, entry.diaryId ?? 1),
        date: payload.date,
        ...withAudience(entry, payload.visibility, payload.audience),
        format: payload.format || 'plain',
      };
      placeInlineImages(state, updated, entry.content);
      return updated;
    });
    state.entries = sortEntries(state.entries);
    addMockMentionedPeople(state.people, payload.text);

    await fulfillJson(route, toEntryMutationResponse(state, entryId));
    return true;
  }

  if (updateMatch && request.method() === 'DELETE') {
    const entryId = Number(updateMatch[1]);
    // Another member's entry of a shared diary goes to the bin as well
    const member = state.entries.find((entry) => entry.id === entryId && isMemberEntry(state, entry));
    if (member) {
      state.trash.push({ ...member, deletedAt: new Date().toISOString() });
      state.entries = state.entries.filter((entry) => entry !== member);
    }
    moveToTrash(state, (entry) => entry.id === entryId);
    await fulfillJson(route, { success: true });
    return true;
  }

  const taskMatch = /^\/api\/entries\/(\d+)\/tasks$/.exec(pathname);
  if (taskMatch && request.method() === 'PATCH') {
    const entryId = Number(taskMatch[1]);
    const payload = request.postDataJSON() as { line: number; checked: boolean; text?: string };
    state.taskRequests.push({ entryId, ...payload });
    const entry = state.entries.find((candidate) => candidate.id === entryId);
    const lines = entry?.content.split('\n') ?? [];
    const match = TASK_LINE.exec(lines[payload.line] ?? '');
    // Named by its text from the open tasks list, the task must still read that way on its line
    if (payload.text !== undefined && match?.[3].slice(1).trim() !== payload.text.trim()) {
      await fulfillApiError(route, 409, 'ENTRY_TASK_STALE', 'That task changed in its entry since the list was loaded.');
      return true;
    }
    if (!entry || !match) {
      await fulfillJson(route, { message: 'That line is no longer a task. Reload the entry and try again.' }, { status: 409 });
      return true;
    }

    lines[payload.line] = `${match[1]}${payload.checked ? 'x' : ' '}${match[3]}`;
    const content = lines.join('\n');
    // Like the server, a run of ticks keeps one revision: the version from before the first tick
    const latest = state.revisions[entryId]?.at(-1);
    if (content !== entry.content && (!latest || withoutTicks(latest.content) !== withoutTicks(entry.content))) {
      state.revisions[entryId] = [...(state.revisions[entryId] || []), revisionBefore(state, entry)];
    }
    state.entries = state.entries.map((candidate) => (candidate.id === entryId ? { ...candidate, content } : candidate));
    await fulfillJson(route, toEntryMutationResponse(state, entryId));
    return true;
  }

  const toggleFavoriteMatch = /^\/api\/entries\/(\d+)\/favorite$/.exec(pathname);
  if (toggleFavoriteMatch && request.method() === 'PATCH') {
    const entryId = Number(toggleFavoriteMatch[1]);
    const payload = request.postDataJSON() as { isFavorite: boolean };

    state.entries = state.entries.map((entry) =>
      entry.id === entryId ? { ...entry, is_favorite: payload.isFavorite } : entry,
    );
    await fulfillJson(route, toEntryMutationResponse(state, entryId));
    return true;
  }

  const toggleVisibilityMatch = /^\/api\/entries\/(\d+)\/visibility$/.exec(pathname);
  if (toggleVisibilityMatch && request.method() === 'PATCH') {
    const entryId = Number(toggleVisibilityMatch[1]);
    const payload = request.postDataJSON() as { visibility: MockEntry['visibility']; audience?: MockEntry['audience'] };

    state.entries = state.entries.map((entry) =>
      entry.id === entryId ? { ...entry, ...withAudience(entry, payload.visibility, payload.audience) } : entry,
    );
    await fulfillJson(route, toEntryMutationResponse(state, entryId));
    return true;
  }

  const toggleArchiveMatch = /^\/api\/entries\/(\d+)\/archive$/.exec(pathname);
  if (toggleArchiveMatch && request.method() === 'PATCH') {
    const entryId = Number(toggleArchiveMatch[1]);
    const payload = request.postDataJSON() as { isArchived: boolean };

    state.entries = state.entries.map((entry) =>
      entry.id === entryId ? { ...entry, is_archived: payload.isArchived } : entry,
    );
    await fulfillJson(route, toEntryMutationResponse(state, entryId));
    return true;
  }

  const backlinksMatch = /^\/api\/entries\/(\d+)\/backlinks$/.exec(pathname);
  if (backlinksMatch && request.method() === 'GET') {
    const backlinks = getMockBacklinks(state, Number(backlinksMatch[1]));
    await fulfillJson(
      route,
      backlinks ?? { message: 'Entry not found', statusCode: 404 },
      { status: backlinks ? 200 : 404 },
    );
    return true;
  }

  const historyMatch = /^\/api\/entries\/(\d+)\/history$/.exec(pathname);
  if (historyMatch) {
    const entryId = Number(historyMatch[1]);
    await fulfillJson(route, (state.revisions[entryId] || []).map(toRevisionResponse));
    return true;
  }

  const deleteRevisionMatch = /^\/api\/entries\/(\d+)\/history\/(\d+)$/.exec(pathname);
  if (deleteRevisionMatch && request.method() === 'DELETE') {
    const entryId = Number(deleteRevisionMatch[1]);
    const revisionId = Number(deleteRevisionMatch[2]);
    state.revisions[entryId] = (state.revisions[entryId] || []).filter((revision) => revision.id !== revisionId);
    await fulfillJson(route, { success: true });
    return true;
  }

  return false;
}

export async function handleEntriesRoutes(context: RouteContext): Promise<boolean> {
  if (await handleEntryListRoute(context) || await handleEntriesCollectionRoute(context)) {
    return true;
  }

  if (await handleEntryMutationRoutes(context)) {
    return true;
  }

  return false;
}
