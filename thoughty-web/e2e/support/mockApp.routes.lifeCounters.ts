import type { components } from '../../src/generated/openapi';
import { periodOfDay } from '../../src/components/Life/lifeSequence';
import { isMockEntryLocked } from './mockApp.content-lock';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { mockMentions } from './mockApp.routes.people';
import type { MockAppState, MockEntry } from './mockApp.shared';
import { ownEntries, ownEntry } from './mockApp.social-shared';

type Schemas = components['schemas'];
type Metric = Pick<Schemas['LifeMetricResponseDto'], 'id' | 'type' | 'frequency'> & Partial<Pick<Schemas['LifeMetricResponseDto'], 'counterTags' | 'counterPersonIds' | 'counterGroups'>>;
type Value = Schemas['LifeValueResponseDto'];

/** A check-in's reflection as kept (slice 8): one of the writer's entries, with the day of its check-in. */
export interface MockLifeReflection {
  id: number;
  entryId: number;
  day: string;
}

export const MOCK_REFLECTION_LIMIT = 20;
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;

/** The entries a counter counts: the writer's own, no sealed time capsule and, unless unlocked, no locked entry (as Stats). */
const countedEntries = (state: MockAppState): MockEntry[] => ownEntries(state)
  .filter((entry) => !entry.capsule || entry.capsule.openedAt)
  .filter((entry) => !isMockEntryLocked(entry, state) || state.contentLock.requestUnlocked);

/** Whether an entry is one the counter counts: one of its tags, one of its people, or someone of its groups mentioned. */
function matches(state: MockAppState, metric: Metric, entry: MockEntry): boolean {
  if (entry.tags.some((tag) => (metric.counterTags ?? []).includes(tag))) return true;
  const groups = (metric.counterGroups ?? []).map((group) => group.toLowerCase());
  return state.people.some((person) => mockMentions(entry, person)
    && ((metric.counterPersonIds ?? []).includes(person.id) || (person.groups ?? []).some((group) => groups.includes(group.toLowerCase()))));
}

/** A mood metric's worked-out periods: every period with an entry with a mood, the average of those moods to two decimals. */
function mockMoodValues(state: MockAppState, metric: Metric): Value[] {
  const moods = new Map<string, number[]>();
  for (const entry of countedEntries(state)) {
    if (entry.mood === null || entry.mood === undefined) continue;
    const period = periodOfDay(metric.frequency, entry.date);
    moods.set(period, [...(moods.get(period) ?? []), entry.mood]);
  }
  return [...moods].map(([period, values]) => ({
    metricId: metric.id, period, value: Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 100) / 100, text: null, notApplicable: false, counted: true,
  }));
}

/** A counter's counted periods (ADR 0029 › Counters): every period the writer wrote in, with how many entries match; a mood metric's averages. */
export function mockCountedValues(state: MockAppState, metric: Metric): Value[] {
  if (metric.type === 'mood') return mockMoodValues(state, metric);
  if (metric.type !== 'counter') return [];
  const counts = new Map<string, number>();
  for (const entry of countedEntries(state)) {
    const period = periodOfDay(metric.frequency, entry.date);
    counts.set(period, (counts.get(period) ?? 0) + (matches(state, metric, entry) ? 1 : 0));
  }
  return [...counts].map(([period, count]) => ({ metricId: metric.id, period, value: count, text: null, notApplicable: false, counted: true }));
}

/** Whether the writer wrote an entry in a counter's period, so it counts itself (`409 LIFE_COUNTER_COUNTED` on a typed count). */
export const mockIsCounted = (state: MockAppState, metric: Metric, period: string): boolean =>
  metric.type === 'counter' && countedEntries(state).some((entry) => periodOfDay(metric.frequency, entry.date) === period);

/** A metric's values as the API lists them: a counter's counted periods in place of the counts typed before. */
export function mockValuesWithCounts(state: MockAppState, metric: Metric, typed: readonly Value[]): Value[] {
  const counted = mockCountedValues(state, metric);
  const periods = new Set(counted.map((value) => value.period));
  return [...typed.filter((value) => !periods.has(value.period)), ...counted].sort((left, right) => left.period.localeCompare(right.period));
}

/** A day's reflections as the API answers them, the first written first; entries in the recycle bin left out. */
export function mockReflectionsOf(state: MockAppState, day: string): Schemas['LifeCheckInReflectionResponseDto'][] {
  return state.life.reflections.flatMap((reflection) => {
    const entry = ownEntry(state, reflection.entryId);
    if (!entry || reflection.day !== day) return [];
    const sealed = Boolean(entry.capsule && !entry.capsule.openedAt);
    return [{ id: reflection.id, day: reflection.day, entryId: entry.id, entryDate: entry.date, entryTitle: sealed ? null : entry.title ?? null }];
  });
}

/** `/api/life/check-in/reflections` as the API answers it (slice 8): keeping an entry as a day's reflection, and letting it go. */
export async function handleLifeReflectionRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const method = request.method();
  const life = state.life;
  if (pathname === '/api/life/check-in/reflections' && method === 'POST') {
    const { day, entryId } = request.postDataJSON() as Schemas['CreateLifeCheckInReflectionDto'];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fulfillApiError(route, 400, 'VALIDATION_FAILED', 'day must be a day').then(() => true);
    if (!ownEntry(state, entryId)) return fulfillApiError(route, 404, 'ENTRY_NOT_FOUND', 'Entry not found').then(() => true);
    let reflection = life.reflections.find((item) => item.entryId === entryId);
    if (reflection?.day !== day) {
      if (life.reflections.filter((item) => item.day === day).length >= MOCK_REFLECTION_LIMIT) {
        return fulfillApiError(route, 400, 'LIFE_REFLECTION_LIMIT_REACHED', 'Reflection limit reached for this day').then(() => true);
      }
      if (reflection) reflection.day = day;
      else {
        reflection = { id: nextId(life.reflections), entryId, day };
        life.reflections.push(reflection);
      }
    }
    const kept = reflection;
    await fulfillJson(route, mockReflectionsOf(state, day).find((item) => item.id === kept.id), { status: 201 });
    return true;
  }
  const match = /^\/api\/life\/check-in\/reflections\/(\d+)$/.exec(pathname);
  if (match && method === 'DELETE') {
    const id = Number(match[1]);
    if (!life.reflections.some((item) => item.id === id)) return fulfillApiError(route, 404, 'LIFE_REFLECTION_NOT_FOUND', 'Reflection not found').then(() => true);
    life.reflections = life.reflections.filter((item) => item.id !== id);
    await fulfillJson(route, { success: true });
    return true;
  }
  return false;
}

type Sources = Pick<Schemas['LifeMetricResponseDto'], 'counterTags' | 'counterPersonIds' | 'counterGroups'>;
const trimmed = (list: readonly string[] | undefined) => [...new Set((list ?? []).map((item) => item.trim()).filter(Boolean))];

/**
 * A metric's counter sources once `draft` applies (`current` for a counter's own), as `resolveCounterSources` settles
 * them: a counter counts at least one tag, person or group (`400 LIFE_COUNTER_SOURCE_REQUIRED`) of the writer's people
 * (`404 PERSON_NOT_FOUND`); another type none (`400 LIFE_METRIC_SCALE_INVALID` when sent some).
 */
export function mockCounterSources(
  state: MockAppState,
  type: Schemas['LifeMetricResponseDto']['type'],
  draft: Partial<Schemas['CreateLifeMetricDto']>,
  current: Partial<Sources> | null,
): Sources | { status: number; code: string } {
  const given = [draft.counterTags, draft.counterPersonIds, draft.counterGroups];
  if (type !== 'counter') {
    return given.some((list) => (list?.length ?? 0) > 0)
      ? { status: 400, code: 'LIFE_METRIC_SCALE_INVALID' }
      : { counterTags: [], counterPersonIds: [], counterGroups: [] };
  }
  const sources = {
    counterTags: draft.counterTags === undefined ? current?.counterTags ?? [] : trimmed(draft.counterTags),
    counterPersonIds: [...new Set(draft.counterPersonIds ?? current?.counterPersonIds ?? [])],
    counterGroups: draft.counterGroups === undefined ? current?.counterGroups ?? [] : trimmed(draft.counterGroups),
  };
  if (current && given.every((list) => list === undefined)) return sources;
  if (sources.counterTags.length + sources.counterPersonIds.length + sources.counterGroups.length === 0) return { status: 400, code: 'LIFE_COUNTER_SOURCE_REQUIRED' };
  if (sources.counterPersonIds.some((id) => !state.people.some((person) => person.id === id))) return { status: 404, code: 'PERSON_NOT_FOUND' };
  return sources;
}
