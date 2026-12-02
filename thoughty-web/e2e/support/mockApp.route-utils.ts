import { STATUS_CODES } from 'node:http';

import type { Request, Route } from '@playwright/test';

import type { components } from '../../src/generated/openapi';

import { checkMockResponse, recordContractViolations } from './mockApp.contract';
import type { MockAppState, MockEntry, MockEntryRevision } from './mockApp.shared';
import { isMockWithheld } from './mockApp.content-lock';

export type RouteContext = {
  route: Route;
  request: Request;
  url: URL;
  pathname: string;
  searchParams: URLSearchParams;
  state: MockAppState;
};

export function fulfillJson(
  route: Route,
  body: unknown,
  options: { status?: number; headers?: Record<string, string> } = {},
) {
  const status = options.status ?? 200;
  const request = route.request();
  recordContractViolations(checkMockResponse(request.method(), new URL(request.url()).pathname, status, body));
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: options.headers,
    body: JSON.stringify(body),
  });
}

/**
 * Answers as the proxy in front of the API does while the API is down: a 503 with an empty JSON body and no
 * `code`. It is not an answer of the API, so it is not checked against the contract (a route that documents a
 * 503 of its own, such as FEATURE_DISABLED, would otherwise ask for the API's error body).
 */
export function fulfillApiUnreachable(route: Route) {
  return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
}

/** Answers like the API's errors: Nest's body plus the stable `code` the web app translates (docs/architecture.md). */
export function fulfillApiError(route: Route, statusCode: number, code: string, message: string | string[]) {
  return fulfillJson(route, { statusCode, message, error: STATUS_CODES[statusCode] ?? 'Error', code }, { status: statusCode });
}

/**
 * A boolean query flag as the API's `@StrictBoolean()` reads it: true or 1, false or 0, and `fallback`
 * (the API's default) when it is not sent. `refuseInvalidQueryParameters` has already refused anything else.
 */
/** Whether `timeZone` is an IANA time zone, as the API checks one before keeping it. */
export function isTimeZone(timeZone: unknown): boolean {
  if (typeof timeZone !== 'string' || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function readQueryFlag(searchParams: URLSearchParams, name: string, fallback: boolean): boolean {
  const value = searchParams.get(name);
  if (value === null) return fallback;
  return value === 'true' || value === '1';
}

export function sortStrings(values: string[]): string[] {
  return [...values].sort((left, right) => left.localeCompare(right));
}

/** A revision as the history answers it (`EntryRevisionResponseDto`): the fields a revision never had are null or empty. */
export function toRevisionResponse(revision: MockEntryRevision): components['schemas']['EntryRevisionResponseDto'] {
  return {
    ...revision,
    title: revision.title ?? null,
    timeOfDay: revision.timeOfDay ?? null,
    mood: revision.mood ?? null,
    feelings: revision.feelings ?? [],
    editedBy: revision.editedBy ?? null,
  };
}

/**
 * An entry exactly as the API serializes it (`EntryResponseDto`), so the mock cannot drift from the contract.
 * A sealed time capsule shows only its date, diary, flags and when it opens; a locked one, unless the request
 * carries the unlock, only its title beside them.
 */
export function toEntryResponse(entry: MockEntry, state: MockAppState): components['schemas']['EntryResponseDto'] {
  const response = sealedOrOpenResponse(entry, state);
  return isMockWithheld(entry, state)
    ? { ...response, mood: null, feelings: [], location: null, tags: [], content: '', withheld: true, ...(response.attachments ? { attachments: [] } : {}) }
    : response;
}

function sealedOrOpenResponse(entry: MockEntry, state: MockAppState): components['schemas']['EntryResponseDto'] {
  const response = openEntryResponse(entry, state);
  return entry.capsule && !entry.capsule.openedAt
    ? {
        ...response,
        title: null,
        mood: null,
        feelings: [],
        location: null,
        tags: [],
        content: '',
        ...(response.attachments ? { attachments: [] } : {}),
        sealed_until: entry.capsule.openAt,
        reread_on: null,
      }
    : response;
}

function openEntryResponse(entry: MockEntry, state: MockAppState): components['schemas']['EntryResponseDto'] {
  const diary = state.diaries.find((candidate) => candidate.id === (entry.diaryId ?? 1));

  return {
    id: entry.id,
    user_id: entry.userId ?? state.user.id,
    diary_id: entry.diaryId ?? null,
    date: entry.date,
    index: entry.index,
    title: entry.title ?? null,
    time_of_day: entry.time_of_day ?? null,
    mood: entry.mood ?? null,
    feelings: entry.feelings ?? [],
    location: entry.location ?? null,
    tags: entry.tags,
    content: entry.content,
    format: entry.format ?? 'plain',
    visibility: entry.visibility,
    is_favorite: entry.is_favorite ?? false,
    is_archived: entry.is_archived ?? false,
    is_pinned: entry.is_pinned ?? false,
    diary_name: diary?.name,
    diary_icon: diary?.icon,
    diary_color: diary?.color ?? undefined,
    ...(entry.attachments ? { attachments: entry.attachments } : {}),
    created_at: entry.createdAt ?? `${entry.date}T12:00:00.000Z`,
    sealed_until: null,
    reread_on: entry.rereadOn ?? null,
    is_locked: Boolean(entry.isLocked),
    diary_locked: Boolean(diary?.isLocked),
    withheld: false,
    // The other diaries of the reader's own entry (ADR 0027)
    ...((entry.userId ?? state.user.id) === state.user.id ? { also_in: [...(entry.alsoIn ?? [])].sort((a, b) => a - b) } : {}),
  };
}

/** What the entry mutations answer: success and the entry as it now stands. */
export function toEntryMutationResponse(state: MockAppState, entryId: number): components['schemas']['EntryMutationResponseDto'] | { success: true } {
  const entry = state.entries.find((candidate) => candidate.id === entryId);
  return entry ? { success: true, entry: toEntryResponse(entry, state) } : { success: true };
}

/**
 * What the API answers an AI request about the text of `diaryId`: `403 DIARY_AI_OFF` for a diary with AI off,
 * `403 DIARY_AI_LOCAL` for one on the writer's own model, and `403 DIARY_AI_CONSENT_REQUIRED` for one that asks each
 * time when the request carries no `aiConsent`.
 */
export async function refusedForDiary(
  { route, state }: RouteContext,
  diaryId: number | null | undefined,
  aiConsent: boolean | undefined,
): Promise<boolean> {
  const mode = diaryId == null ? 'on' : state.diaries.find((diary) => diary.id === diaryId)?.aiMode;
  if (mode === 'local') {
    await fulfillApiError(route, 403, 'DIARY_AI_LOCAL', 'This diary uses only your own AI model: Thoughty does not send its text to its AI provider');
    return true;
  }
  if (mode === 'off') {
    await fulfillApiError(route, 403, 'DIARY_AI_OFF', 'AI is off in this diary');
    return true;
  }
  if (mode === 'ask' && aiConsent !== true) {
    await fulfillApiError(route, 403, 'DIARY_AI_CONSENT_REQUIRED', 'This diary asks before each AI request: confirm what is sent first');
    return true;
  }
  return false;
}

/** The place a create or an edit sends, as the API stores and answers it: null for none, coordinates as a pair. */
export function mockLocation(
  given: components['schemas']['EntryLocationDto'] | null | undefined,
): components['schemas']['EntryLocationResponseDto'] | null {
  const name = given?.name?.trim() || null;
  const paired = typeof given?.latitude === 'number' && typeof given.longitude === 'number';
  if (!name && !paired) return null;
  return { name, latitude: paired ? given.latitude ?? null : null, longitude: paired ? given.longitude ?? null : null };
}
