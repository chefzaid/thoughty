import type { components } from '../../src/generated/openapi';
import { isMockEntryLocked } from './mockApp.content-lock';
import { periodFits } from './mockApp.life-definitions';
import { handleLifeReflectionRoutes, mockReflectionsOf } from './mockApp.routes.lifeCounters';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { nextSendAt } from './mockApp.routes.opt-in-emails';
import { mockPushDevices } from './mockApp.routes.push-devices';
import type { MockAppState, MockEntry } from './mockApp.shared';
import { ownEntries, ownEntry } from './mockApp.social-shared';
import { mockCalendarInUse, writersWeekOf } from './mockApp.routes.writers-calendar';

type Schemas = components['schemas'];
type Reminder = Schemas['LifeCheckInReminderDto'];

/** A note on a value: one of the writer's entries linked to a period of a metric (slice 7), or to a log item (slice 8). */
export interface MockLifeEntryLink {
  id: number;
  entryId: number;
  metricId: number | null;
  period: string | null;
  logItemId?: number | null;
}

/** The check-in reminder as kept: off, at 19:00, until saved. */
export type MockCheckInReminder = Pick<Reminder, 'enabled' | 'push' | 'deliveryHour'>;

export const MOCK_LIFE_LINK_LIMIT = 20;
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
/** The first day of the period a link names, to sort the latest first. */
const periodStart = (period: string) => (period.length === 4 ? `${period}-01-01` : period.length === 7 && !period.includes('Q') ? `${period}-01` : period.replace(/Q(\d)/, (_, quarter: string) => String(Number(quarter) * 3 - 2).padStart(2, '0')));

function linkOf(state: MockAppState, link: MockLifeEntryLink): Schemas['LifeEntryLinkResponseDto'] | null {
  const entry = ownEntry(state, link.entryId);
  const metric = state.life.metrics.find((item) => item.id === link.metricId);
  const item = state.life.logItems.find((each) => each.id === link.logItemId);
  const log = item ? state.life.logs.find((each) => each.id === item.logId) : undefined;
  const area = state.life.areas.find((each) => each.id === (metric?.areaId ?? log?.areaId));
  if (!entry || !area || (!metric && !log)) return null;
  const sealed = Boolean(entry.capsule && !entry.capsule.openedAt);
  return {
    id: link.id, entryId: entry.id, entryDate: entry.date, entryTitle: sealed ? null : entry.title ?? null, metricId: metric?.id ?? null,
    metricName: metric?.name ?? null, frequency: metric?.frequency ?? null, period: metric ? link.period : null,
    logItemId: item?.id ?? null, logItemTitle: item?.title ?? null, logId: log?.id ?? null, logName: log?.name ?? null,
    areaId: area.id, areaName: area.name, areaIcon: area.icon,
  };
}

/** Every link whose entry is out of the recycle bin, the latest period first. */
function linksOf(state: MockAppState, metricIds: ReadonlySet<number> | null = null): Schemas['LifeEntryLinkResponseDto'][] {
  return state.life.entryLinks
    .filter((link) => metricIds === null || (link.metricId !== null && metricIds.has(link.metricId)))
    .map((link) => linkOf(state, link))
    .filter((link): link is Schemas['LifeEntryLinkResponseDto'] => link !== null)
    .sort((left, right) => periodStart(right.period ?? '0000').localeCompare(periodStart(left.period ?? '0000')) || right.entryDate.localeCompare(left.entryDate) || right.id - left.id);
}

const excerpt = (entry: MockEntry) => entry.content.replaceAll(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s*)?/gm, '').replaceAll(/[#*_>`]/g, '').replaceAll(/\s+/g, ' ').trim().slice(0, 160);

/** The writer's entries in the area's diary (home or shown there) or with one of its tags, the latest first. */
function areaEntries(state: MockAppState, area: { diaryId?: number | null; tags?: string[] }, limit: number) {
  const tags = area.tags ?? [];
  const matching = ownEntries(state)
    .filter((entry) => !entry.capsule || entry.capsule.openedAt)
    .filter((entry) => !isMockEntryLocked(entry, state) || state.contentLock.requestUnlocked)
    .filter((entry) => (area.diaryId != null && ((entry.diaryId ?? 1) === area.diaryId || (entry.alsoIn ?? []).includes(area.diaryId)))
      || entry.tags.some((tag) => tags.includes(tag)))
    .sort((left, right) => right.date.localeCompare(left.date) || right.index - left.index || right.id - left.id);
  return {
    entries: matching.slice(0, limit).map((entry) => ({
      id: entry.id, date: entry.date, title: entry.title ?? null, excerpt: excerpt(entry), tags: entry.tags, diaryId: entry.diaryId ?? 1,
    })),
    hasMore: matching.length > limit,
  };
}

/** The writer's entries written during a log item's days, the latest first. */
function logItemEntries(state: MockAppState, item: { occurredOn: string | null; endedOn: string | null }, limit: number) {
  if (!item.occurredOn) return { entries: [], hasMore: false };
  const from = item.occurredOn;
  const to = item.endedOn ?? item.occurredOn;
  const matching = ownEntries(state)
    .filter((entry) => !entry.capsule || entry.capsule.openedAt)
    .filter((entry) => !isMockEntryLocked(entry, state) || state.contentLock.requestUnlocked)
    .filter((entry) => entry.date >= from && entry.date <= to)
    .sort((left, right) => right.date.localeCompare(left.date) || right.index - left.index || right.id - left.id);
  return {
    entries: matching.slice(0, limit).map((entry) => ({
      id: entry.id, date: entry.date, title: entry.title ?? null, excerpt: excerpt(entry), tags: entry.tags, diaryId: entry.diaryId ?? 1,
    })),
    hasMore: matching.length > limit,
  };
}

function reminderOf(state: MockAppState): Reminder {
  const reminder = state.life.checkInReminder;
  const on = reminder.enabled || reminder.push;
  // The reminder follows the writer's time zone (ADR 0030)
  const { timeZone } = mockCalendarInUse(state);
  return {
    ...reminder,
    timeZone,
    nextSendAt: on ? nextSendAt(reminder.deliveryHour, timeZone, 'day') : null,
    emailAvailable: true,
    pushAvailable: mockPushDevices(state).devices.length > 0,
  };
}

/**
 * `/api/life` slice 7 as the API answers it: notes on values (each the writer's entry linked to a metric's period, within
 * the limits), an area's entries from its diary and tags, the check-in's metrics, values and notes, and its reminder.
 */
export async function handleLifeLinkRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const method = request.method();
  const life = state.life;

  if (await handleLifeReflectionRoutes(context)) return true;
  const itemMatch = /^\/api\/life\/log-items\/(\d+)\/entry-links$/.exec(pathname);
  if (itemMatch && method === 'POST') {
    const item = life.logItems.find((each) => each.id === Number(itemMatch[1]));
    const { entryId } = request.postDataJSON() as Schemas['CreateLifeItemEntryLinkDto'];
    if (!item) return fulfillApiError(route, 404, 'LIFE_LOG_ITEM_NOT_FOUND', 'Log item not found').then(() => true);
    if (life.logs.find((log) => log.id === item.logId)?.archived) return fulfillApiError(route, 409, 'LIFE_LOG_ARCHIVED', 'An archived log keeps its items as they are').then(() => true);
    if (!ownEntry(state, entryId)) return fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found').then(() => true);
    let link = life.entryLinks.find((each) => each.logItemId === item.id && each.entryId === entryId);
    if (!link) {
      const forItem = life.entryLinks.filter((each) => each.logItemId === item.id).length;
      const forEntry = life.entryLinks.filter((each) => each.entryId === entryId).length;
      if (forItem >= MOCK_LIFE_LINK_LIMIT || forEntry >= MOCK_LIFE_LINK_LIMIT) {
        return fulfillApiError(route, 400, 'LIFE_ENTRY_LINK_LIMIT_REACHED', 'Note limit reached for this value or entry').then(() => true);
      }
      link = { id: nextId(life.entryLinks), entryId, metricId: null, period: null, logItemId: item.id };
      life.entryLinks.push(link);
    }
    await fulfillJson(route, linkOf(state, link), { status: 201 });
    return true;
  }
  if (pathname === '/api/life/entry-links' && method === 'GET') {
    await fulfillJson(route, { links: linksOf(state) });
    return true;
  }
  const linkMatch = /^\/api\/life\/metrics\/(\d+)\/entry-links$/.exec(pathname);
  if (linkMatch && method === 'POST') {
    const metric = life.metrics.find((item) => item.id === Number(linkMatch[1]));
    const body = request.postDataJSON() as Schemas['CreateLifeEntryLinkDto'];
    const { entryId } = body;
    let { period } = body;
    if (!metric) return fulfillApiError(route, 404, 'LIFE_METRIC_NOT_FOUND', 'Metric not found').then(() => true);
    if (!periodFits(metric.frequency, period)) return fulfillApiError(route, 400, 'LIFE_PERIOD_INVALID', 'This period does not match the metric’s frequency').then(() => true);
    period = writersWeekOf(state, metric.frequency, period);
    if (metric.archived) return fulfillApiError(route, 409, 'LIFE_METRIC_ARCHIVED', 'An archived metric keeps its values as they are').then(() => true);
    if (!ownEntry(state, entryId)) return fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found').then(() => true);
    let link = life.entryLinks.find((item) => item.metricId === metric.id && item.period === period && item.entryId === entryId);
    if (!link) {
      const forValue = life.entryLinks.filter((item) => item.metricId === metric.id && item.period === period).length;
      const forEntry = life.entryLinks.filter((item) => item.entryId === entryId).length;
      if (forValue >= MOCK_LIFE_LINK_LIMIT || forEntry >= MOCK_LIFE_LINK_LIMIT) {
        return fulfillApiError(route, 400, 'LIFE_ENTRY_LINK_LIMIT_REACHED', 'Note limit reached for this value or entry').then(() => true);
      }
      link = { id: nextId(life.entryLinks), entryId, metricId: metric.id, period, logItemId: null };
      life.entryLinks.push(link);
    }
    await fulfillJson(route, linkOf(state, link), { status: 201 });
    return true;
  }
  const unlinkMatch = /^\/api\/life\/entry-links\/(\d+)$/.exec(pathname);
  if (unlinkMatch && method === 'DELETE') {
    const id = Number(unlinkMatch[1]);
    if (!life.entryLinks.some((link) => link.id === id)) return fulfillApiError(route, 404, 'LIFE_ENTRY_LINK_NOT_FOUND', 'Note link not found').then(() => true);
    life.entryLinks = life.entryLinks.filter((link) => link.id !== id);
    await fulfillJson(route, { success: true });
    return true;
  }
  const entriesMatch = /^\/api\/life\/areas\/(\d+)\/entries$/.exec(pathname);
  if (entriesMatch && method === 'GET') {
    const area = life.areas.find((item) => item.id === Number(entriesMatch[1]));
    if (!area) return fulfillApiError(route, 404, 'LIFE_AREA_NOT_FOUND', 'Life area not found').then(() => true);
    const limit = Number(new URL(request.url()).searchParams.get('limit') ?? 10);
    await fulfillJson(route, area.diaryId == null && !(area.tags ?? []).length ? { entries: [], hasMore: false } : areaEntries(state, area, limit));
    return true;
  }
  const itemEntriesMatch = /^\/api\/life\/log-items\/(\d+)\/entries$/.exec(pathname);
  if (itemEntriesMatch && method === 'GET') {
    const item = life.logItems.find((each) => each.id === Number(itemEntriesMatch[1]));
    if (!item) return fulfillApiError(route, 404, 'LIFE_LOG_ITEM_NOT_FOUND', 'Log item not found').then(() => true);
    const limit = Number(new URL(request.url()).searchParams.get('limit') ?? 10);
    await fulfillJson(route, logItemEntries(state, item, limit));
    return true;
  }
  if (pathname === '/api/life/check-in' && method === 'GET') {
    const today = new URL(request.url()).searchParams.get('today') ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return fulfillApiError(route, 400, 'VALIDATION_FAILED', 'today must be a day').then(() => true);
    await fulfillJson(route, mockCheckIn(context, today));
    return true;
  }
  if (pathname === '/api/life/check-in/reminder') {
    if (method === 'PUT') {
      const changes = request.postDataJSON() as Schemas['UpdateLifeCheckInReminderDto'];
      life.checkInReminder = { enabled: changes.enabled, push: changes.push, deliveryHour: changes.deliveryHour };
    } else if (method !== 'GET') return false;
    await fulfillJson(route, reminderOf(state));
    return true;
  }
  return false;
}

/** The check-in's tracked areas and their metrics it asks for, with values and notes from 1 January of the year before. */
function mockCheckIn({ state }: RouteContext, today: string): Schemas['LifeCheckInResponseDto'] {
  const since = `${Number(today.slice(0, 4)) - 1}`;
  const areas = [...state.life.areas].filter((area) => !area.archived).sort((left, right) => left.position - right.position || left.id - right.id);
  const order = new Map(areas.map((area, index) => [area.id, index]));
  const metrics = state.life.metrics
    .filter((metric) => order.has(metric.areaId) && !metric.archived && metric.checkIn !== false)
    .sort((left, right) => (order.get(left.areaId) ?? 0) - (order.get(right.areaId) ?? 0) || left.position - right.position || left.id - right.id);
  const ids = new Set(metrics.map((metric) => metric.id));
  const detail = (metric: (typeof metrics)[number]) => ({
    startsOn: null, endsOn: null, eraId: null, scaleId: null, replacesMetricId: null, checkIn: true, counterTags: [], counterPersonIds: [], counterGroups: [], formula: null,
    rollup: null, logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null, target: null, habit: false, plannedDays: [], scoreWeight: 1, ...metric, step: metric.step ?? null,
    valueCount: state.life.values.filter((value) => value.metricId === metric.id).length, replacedByMetricId: null,
  });
  return {
    areas: areas.map((area) => ({ startsOn: null, endsOn: null, eraId: null, diaryId: null, tags: [], scoreWeight: 1, sensitive: false, ...area, metricCount: 0 })),
    metrics: metrics.map(detail),
    values: state.life.values.filter((value) => ids.has(value.metricId) && value.period.slice(0, 4) >= since).map((value) => ({ ...value, counted: false })),
    links: linksOf(state, ids).filter((link) => (link.period ?? '').slice(0, 4) >= since),
    reflections: mockReflectionsOf(state, today),
  };
}
