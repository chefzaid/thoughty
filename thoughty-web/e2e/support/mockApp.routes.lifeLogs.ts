import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockLifeState } from './mockApp.routes.life';
import { mockFedMetrics } from './mockApp.routes.lifeRollups';
import { mockLifeOnThisDay } from './mockApp.lifeOnThisDay';

type Schemas = components['schemas'];
type LifeLog = Schemas['LifeLogResponseDto'];
/** A log as kept; its item count and fields are worked out when answered. */
export type MockLifeLog = Omit<LifeLog, 'itemCount' | 'fields'>;
export type MockLifeLogField = Schemas['LifeLogFieldResponseDto'];
type LifeLogItemResponse = Schemas['LifeLogItemResponseDto'];
/** A log item of the mock; a seed may leave the repeat and the tags out, which the API then gives as none. */
export type MockLifeLogItem = Omit<LifeLogItemResponse, 'repeatEvery' | 'repeatUntil' | 'tags'> & Partial<Pick<LifeLogItemResponse, 'repeatEvery' | 'repeatUntil' | 'tags'>>;
const served = (item: MockLifeLogItem): LifeLogItemResponse => ({ repeatEvery: null, repeatUntil: null, tags: [], ...item });
type FieldDraft = Schemas['CreateLifeLogFieldDto'];
type ValueInput = Schemas['LifeLogItemValueInputDto'];

export const MOCK_LIFE_LOG_LIMITS = { logs: 20, fields: 30, items: 5000 } as const;

const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
const byPosition = <T extends { position: number; id: number }>(items: readonly T[]) => [...items].sort((a, b) => a.position - b.position || a.id - b.id);

export function mockLogOf(life: MockLifeState, log: MockLifeLog): LifeLog {
  return {
    ...log,
    itemCount: life.logItems.filter((item) => item.logId === log.id).length,
    fields: byPosition(life.logFields.filter((field) => field.logId === log.id)),
  };
}

/** A field's definition as the API resolves it: a rating 1 to 5 unless given, a day or a link with nothing else. */
function fieldDefinition(draft: FieldDraft, current?: MockLifeLogField) {
  const type = draft.type ?? current?.type ?? 'text';
  const kept = current && current.type === type ? current : null;
  const pick = <T,>(given: T | undefined, own: T | undefined, fallback: T): T => (given !== undefined ? given : own !== undefined && kept ? own : fallback);
  const rating = type === 'rating';
  const ranged = rating || type === 'number' || type === 'money';
  return {
    type,
    minValue: ranged ? pick(draft.minValue, kept?.minValue, rating ? 1 : null) : (type === 'boolean' ? 0 : null),
    maxValue: ranged ? pick(draft.maxValue, kept?.maxValue, rating ? 5 : null) : (type === 'boolean' ? 1 : null),
    unit: type === 'number' || type === 'money' ? pick(draft.unit, kept?.unit, null) : null,
    labels: type === 'choice' || rating ? pick(draft.labels, kept?.labels, []) : [],
  };
}

const isWebLink = (text: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(text).protocol);
  } catch {
    return false;
  }
};

/** A value sent for a field, as stored, or null to clear it; false when the field does not take it. */
function storedValue(field: MockLifeLogField, input: ValueInput): Schemas['LifeLogItemValueDto'] | null | false {
  const value = input.value ?? null;
  const text = input.text ?? null;
  const date = input.date ?? null;
  if (value === null && text === null && date === null) return null;
  const stored = { fieldId: field.id, value, text, date };
  switch (field.type) {
    case 'text':
      return text !== null && value === null && date === null && stored;
    case 'link':
      return text !== null && isWebLink(text) && stored;
    case 'date':
      return date !== null && value === null && text === null && stored;
    case 'choice':
      return value !== null && field.labels.some((option) => option.value === value) && stored;
    default: {
      if (value === null || text !== null || date !== null) return false;
      if ((field.type === 'rating' || field.type === 'boolean') && !Number.isInteger(value)) return false;
      return (field.minValue === null || value >= field.minValue) && (field.maxValue === null || value <= field.maxValue) && stored;
    }
  }
}

/** The values an item ends with after `inputs`, in the log's field order; a string is the API error code refusing them. */
function valuesAfter(life: MockLifeState, logId: number, current: MockLifeLogItem['values'], inputs: ValueInput[]): MockLifeLogItem['values'] | string {
  const fields = byPosition(life.logFields.filter((field) => field.logId === logId));
  const values = new Map(current.map((value) => [value.fieldId, value]));
  for (const input of inputs) {
    const field = fields.find((item) => item.id === input.fieldId);
    if (!field) return 'LIFE_LOG_FIELD_NOT_FOUND';
    const stored = storedValue(field, input);
    if (stored === false) return 'LIFE_LOG_VALUE_INVALID';
    if (stored === null) values.delete(field.id);
    else values.set(field.id, stored);
  }
  return fields.flatMap((field) => (values.has(field.id) ? [values.get(field.id)!] : []));
}

const datesWork = (occurredOn: string | null, endedOn: string | null) => endedOn === null || (occurredOn !== null && occurredOn <= endedOn);

async function saveItem({ route, request, state }: RouteContext, log: MockLifeLog, item: MockLifeLogItem | null): Promise<void> {
  if (log.archived) return fulfillApiError(route, 409, 'LIFE_LOG_ARCHIVED', 'An archived log keeps its items as they are');
  const body = request.postDataJSON() as Schemas['UpdateLifeLogItemDto'];
  const occurredOn = body.occurredOn !== undefined ? body.occurredOn : (item?.occurredOn ?? null);
  const endedOn = body.endedOn !== undefined ? body.endedOn : (item?.endedOn ?? null);
  const repeatEvery = body.repeatEvery !== undefined ? body.repeatEvery : (item?.repeatEvery ?? null);
  const untilAsked = body.repeatUntil !== undefined ? body.repeatUntil : (item?.repeatUntil ?? null);
  const repeatUntil = repeatEvery ? untilAsked : null;
  if (!datesWork(occurredOn, endedOn) || (repeatEvery && !occurredOn) || (repeatUntil && occurredOn && repeatUntil < occurredOn)) {
    return fulfillApiError(route, 400, 'LIFE_DATES_INVALID', 'These dates are not valid');
  }
  const values = valuesAfter(state.life, log.id, item?.values ?? [], body.values ?? []);
  if (typeof values === 'string') return fulfillApiError(route, values === 'LIFE_LOG_FIELD_NOT_FOUND' ? 404 : 400, values, 'This value is not one the field takes');
  const now = new Date().toISOString();
  const saved: MockLifeLogItem = {
    id: item?.id ?? nextId(state.life.logItems),
    logId: log.id,
    title: body.title?.trim() || item?.title || '',
    status: body.status ?? item?.status ?? 'done',
    occurredOn,
    endedOn,
    repeatEvery,
    repeatUntil,
    tags: body.tags ? [...new Set(body.tags.map((tag) => tag.trim()).filter(Boolean))] : (item?.tags ?? []),
    values,
    createdAt: item?.createdAt ?? now,
    updatedAt: now,
  };
  state.life.logItems = [...state.life.logItems.filter((other) => other.id !== saved.id), saved];
  await fulfillJson(route, served(saved), { status: item ? 200 : 201 });
}

async function saveField({ route, request, state }: RouteContext, log: MockLifeLog, field: MockLifeLogField | null): Promise<void> {
  const body = request.postDataJSON() as FieldDraft;
  const name = body.name?.trim() ?? field?.name ?? '';
  const siblings = state.life.logFields.filter((other) => other.logId === log.id && other.id !== field?.id);
  if (siblings.some((other) => sameName(other.name, name))) return fulfillApiError(route, 409, 'LIFE_LOG_FIELD_NAME_TAKEN', 'A field with this name already exists');
  const definition = fieldDefinition(body, field ?? undefined);
  const filled = field !== null && state.life.logItems.some((item) => item.values.some((value) => value.fieldId === field.id));
  if (filled && definition.type !== field.type) return fulfillApiError(route, 409, 'LIFE_LOG_FIELD_HAS_VALUES', 'A field that items fill cannot change its type');
  if (!field && siblings.length >= MOCK_LIFE_LOG_LIMITS.fields) return fulfillApiError(route, 400, 'LIFE_LOG_FIELD_LIMIT_REACHED', 'Field limit reached');
  const saved: MockLifeLogField = { id: field?.id ?? nextId(state.life.logFields), logId: log.id, name, position: field?.position ?? siblings.length, ...definition };
  state.life.logFields = [...state.life.logFields.filter((other) => other.id !== saved.id), saved];
  await fulfillJson(route, saved, { status: field ? 200 : 201 });
}

/** Removes a log with its fields and items (deleting the log, or its area). */
export function removeMockLogs(life: MockLifeState, logIds: readonly number[]): void {
  const fieldIds = new Set(life.logFields.filter((field) => logIds.includes(field.logId)).map((field) => field.id));
  life.logs = life.logs.filter((log) => !logIds.includes(log.id));
  life.logFields = life.logFields.filter((field) => !fieldIds.has(field.id));
  life.logItems = life.logItems.filter((item) => !logIds.includes(item.logId));
}

/** `/api/life/.../logs`, `/log-fields` and `/log-items` as the API answers them (ADR 0029 › Logs). */
export async function handleLifeLogRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const { life } = state;
  const method = request.method();
  const notFound = (code: string, message: string) => fulfillApiError(route, 404, code, message);

  if (pathname === '/api/life/on-this-day' && method === 'GET') {
    await fulfillJson(route, mockLifeOnThisDay(life, context.searchParams.get('today') ?? new Date().toISOString().slice(0, 10)));
    return true;
  }

  const areaMatch = /^\/api\/life\/areas\/(\d+)\/logs$/.exec(pathname);
  if (areaMatch) {
    const area = life.areas.find((item) => item.id === Number(areaMatch[1]));
    if (!area) await notFound('LIFE_AREA_NOT_FOUND', 'Life area not found');
    else if (method === 'GET') {
      await fulfillJson(route, { logs: byPosition(life.logs.filter((log) => log.areaId === area.id)).map((log) => mockLogOf(life, log)), limits: MOCK_LIFE_LOG_LIMITS });
    } else {
      const body = request.postDataJSON() as Schemas['CreateLifeLogDto'];
      const siblings = life.logs.filter((log) => log.areaId === area.id);
      if (siblings.some((log) => sameName(log.name, body.name.trim()))) await fulfillApiError(route, 409, 'LIFE_LOG_NAME_TAKEN', 'A log with this name already exists');
      else if (siblings.length >= MOCK_LIFE_LOG_LIMITS.logs) await fulfillApiError(route, 400, 'LIFE_LOG_LIMIT_REACHED', 'Log limit reached');
      else {
        const log: MockLifeLog = { id: nextId(life.logs), areaId: area.id, name: body.name.trim(), icon: body.icon?.trim() || null, position: siblings.length, archived: false };
        life.logs.push(log);
        for (const [position, draft] of (body.fields ?? []).entries()) {
          life.logFields.push({ id: nextId(life.logFields), logId: log.id, name: draft.name.trim(), position, ...fieldDefinition(draft) });
        }
        await fulfillJson(route, mockLogOf(life, log), { status: 201 });
      }
    }
    return true;
  }

  const logMatch = /^\/api\/life\/logs\/(\d+)(\/fields|\/items)?$/.exec(pathname);
  if (logMatch) {
    const log = life.logs.find((item) => item.id === Number(logMatch[1]));
    if (!log) await notFound('LIFE_LOG_NOT_FOUND', 'Log not found');
    else if (logMatch[2] === '/fields') await saveField(context, log, null);
    else if (logMatch[2] === '/items' && method === 'GET') {
      const items = life.logItems.filter((item) => item.logId === log.id)
        .sort((a, b) => (b.occurredOn ?? '').localeCompare(a.occurredOn ?? '') || a.title.localeCompare(b.title) || a.id - b.id);
      await fulfillJson(route, { items: [...items.filter((item) => item.occurredOn), ...items.filter((item) => !item.occurredOn)].map(served) });
    } else if (logMatch[2] === '/items') await saveItem(context, log, null);
    else if (method === 'DELETE' && mockFedMetrics(life, [log.id]).length > 0) await fulfillApiError(route, 409, 'LIFE_LOG_FEEDS_METRIC', 'A metric is fed by this log');
    else if (method === 'DELETE') {
      removeMockLogs(life, [log.id]);
      await fulfillJson(route, { success: true });
    } else {
      const body = request.postDataJSON() as Schemas['UpdateLifeLogDto'];
      const name = body.name?.trim() ?? log.name;
      if (life.logs.some((other) => other.areaId === log.areaId && other.id !== log.id && sameName(other.name, name))) {
        await fulfillApiError(route, 409, 'LIFE_LOG_NAME_TAKEN', 'A log with this name already exists');
      } else {
        Object.assign(log, { name, icon: body.icon !== undefined ? (body.icon?.trim() || null) : log.icon, archived: body.archived ?? log.archived });
        await fulfillJson(route, mockLogOf(life, log));
      }
    }
    return true;
  }

  const fieldMatch = /^\/api\/life\/log-fields\/(\d+)$/.exec(pathname);
  if (fieldMatch) {
    const field = life.logFields.find((item) => item.id === Number(fieldMatch[1]));
    const log = field && life.logs.find((item) => item.id === field.logId);
    if (!field || !log) await notFound('LIFE_LOG_FIELD_NOT_FOUND', 'Log field not found');
    else if (method === 'DELETE' && mockFedMetrics(life, [], [field.id]).length > 0) await fulfillApiError(route, 409, 'LIFE_LOG_FEEDS_METRIC', 'A metric sums this field');
    else if (method === 'DELETE') {
      life.logFields = life.logFields.filter((item) => item.id !== field.id);
      life.logItems = life.logItems.map((item) => ({ ...item, values: item.values.filter((value) => value.fieldId !== field.id) }));
      await fulfillJson(route, { success: true });
    } else await saveField(context, log, field);
    return true;
  }

  const itemMatch = /^\/api\/life\/log-items\/(\d+)$/.exec(pathname);
  if (itemMatch) {
    const item = life.logItems.find((candidate) => candidate.id === Number(itemMatch[1]));
    const log = item && life.logs.find((candidate) => candidate.id === item.logId);
    if (!item || !log) await notFound('LIFE_LOG_ITEM_NOT_FOUND', 'Log item not found');
    else if (method === 'DELETE' && log.archived) await fulfillApiError(route, 409, 'LIFE_LOG_ARCHIVED', 'An archived log keeps its items as they are');
    else if (method === 'DELETE') {
      life.logItems = life.logItems.filter((candidate) => candidate.id !== item.id);
      await fulfillJson(route, { success: true });
    } else await saveItem(context, log, item);
    return true;
  }
  return false;
}
