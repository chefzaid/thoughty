import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockAppState, MockEntry } from './mockApp.shared';

type Schemas = components['schemas'];
type LifeEvent = Schemas['LifeEventResponseDto'];
/** An entry's mark as kept: the event's day, title, words and photos are the entry's, read when answered. */
export type MockLifeEvent = Pick<LifeEvent, 'id' | 'entryId' | 'areaId' | 'impact'>;

const LIFE_EVENT_LIMIT = 2000;
const EXCERPT_LENGTH = 200;
const PHOTOS = 3;

const plain = (content: string) => content.replace(/[#*_>`~[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim();
const isOwn = (state: MockAppState, entry: MockEntry) => (entry.userId ?? state.user.id) === state.user.id;
const sealed = (entry: MockEntry) => Boolean(entry.capsule && !entry.capsule.openedAt);

/** An event answered with its entry, as `LifeEventsService` reads it. */
function answer(event: MockLifeEvent, entry: MockEntry): LifeEvent {
  const text = plain(entry.content);
  return {
    ...event,
    date: entry.date,
    title: entry.title ?? null,
    excerpt: text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text,
    photos: (entry.attachments ?? []).filter((file) => file.mimetype.startsWith('image/')).slice(0, PHOTOS)
      .map((file) => ({ id: file.id, storedFilename: file.stored_filename, originalFilename: file.original_filename })),
  };
}

/**
 * `/api/life/events` as the API answers it (ADR 0029 › Life timeline, events and state spans): the writer's entries
 * marked as life events, by the entry's day, sealed time capsules and entries in the recycle bin left out; a mark on one
 * of the writer's entries with one of their areas or none.
 */
export async function handleLifeEventRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const life = state.life;
  if (pathname === '/api/life/events' && request.method() === 'GET') {
    const events = life.events.flatMap((event) => {
      const entry = state.entries.find((each) => each.id === event.entryId);
      return entry && !sealed(entry) ? [answer(event, entry)] : [];
    }).sort((left, right) => left.date.localeCompare(right.date) || left.entryId - right.entryId);
    await fulfillJson(route, { events, limit: LIFE_EVENT_LIMIT });
    return true;
  }
  const match = /^\/api\/life\/events\/(\d+)$/.exec(pathname);
  if (!match) return false;
  const entryId = Number(match[1]);
  const kept = life.events.find((event) => event.entryId === entryId);
  if (request.method() === 'DELETE') {
    if (!kept) {
      await fulfillApiError(route, 404, 'LIFE_EVENT_NOT_FOUND', 'This entry is not marked as a life event');
      return true;
    }
    life.events = life.events.filter((event) => event !== kept);
    await fulfillJson(route, { success: true });
    return true;
  }
  if (request.method() !== 'PUT') return false;
  const entry = state.entries.find((each) => each.id === entryId);
  if (!entry || !isOwn(state, entry) || sealed(entry)) {
    await fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found');
    return true;
  }
  const mark = request.postDataJSON() as Schemas['SetLifeEventDto'];
  const areaId = mark.areaId ?? null;
  if (areaId !== null && !life.areas.some((area) => area.id === areaId)) {
    await fulfillApiError(route, 404, 'LIFE_AREA_NOT_FOUND', 'Life area not found');
    return true;
  }
  if (!kept && life.events.length >= LIFE_EVENT_LIMIT) {
    await fulfillApiError(route, 400, 'LIFE_EVENT_LIMIT_REACHED', 'Life event limit reached');
    return true;
  }
  const event: MockLifeEvent = { id: kept?.id ?? Math.max(0, ...life.events.map((each) => each.id)) + 1, entryId, areaId, impact: mark.impact };
  life.events = [...life.events.filter((each) => each !== kept), event];
  await fulfillJson(route, answer(event, entry));
  return true;
}
