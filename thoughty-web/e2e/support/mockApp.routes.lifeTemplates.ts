import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { MOCK_LIFE_LIMITS, type MockLifeMetric, type MockLifeState } from './mockApp.routes.life';
import { MOCK_LIFE_LOG_LIMITS, removeMockLogs } from './mockApp.routes.lifeLogs';
import { MOCK_LIFE_SCALE_LIMIT } from './mockApp.routes.lifeScales';
import { mockStoredFormula } from './mockApp.routes.lifeFormulas';
import { mockImportTemplateFile, mockTemplateFile } from './mockApp.lifeTemplateFiles';

type Schemas = components['schemas'];
type Language = 'en' | 'fr' | 'es';
type Localized = Record<Language, string>;
type Catalog = Schemas['LifeTemplateListResponseDto'];

/** The API's own templates document (ADR 0029 › Templates), so the mock offers exactly what the API does. */
interface TemplatesDocument {
  version: number;
  scales: Record<string, { name: Localized; min: number; max: number; labels: Record<Language, string[]> }>;
  units: Record<string, Localized>;
  choices?: Record<string, Record<Language, string[]>>;
  areas: Array<{
    key: string; icon: string; color: string; name: Localized; description: Localized;
    subAreas?: Array<{ key: string; name: Localized }>;
    metrics: Array<{
      key: string; subArea?: string; type: Schemas['LifeMetricResponseDto']['type']; frequency: Schemas['LifeMetricResponseDto']['frequency']; direction: 'higher' | 'lower' | 'neutral';
      scale?: string; options?: string; min?: number; max?: number; unit?: string; name: Localized; help?: Localized; formula?: string;
      log?: { area: string; log: string; field?: string };
      plan?: number[];
    }>;
    logs?: Array<{
      key: string; icon: string; name: Localized;
      fields: Array<{ key: string; type: Schemas['LifeLogFieldResponseDto']['type']; scale?: string; options?: string; min?: number; max?: number; unit?: string; name: Localized }>;
    }>;
  }>;
  readyLogs?: TemplatesDocument['areas'][number]['logs'];
  templates: Array<{ key: string; icon: string; name: Localized; description: Localized; areas: Array<{ area: string; metrics?: string[]; logs?: string[] }> }>;
}

/** The keys a catalogue formula reads (`{savings}`). */
const FORMULA_KEY = /\{([a-z0-9-]+)\}/g;

const TEMPLATES_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '../../../thoughty-server/src/modules/life/templates/life-templates.json');
let documentCache: TemplatesDocument | null = null;
const catalogs = new Map<Language, Catalog>();

/** The catalogue in one language, as `GET /api/life/templates` answers it. */
export function mockLifeTemplates(language: Language): Catalog {
  const cached = catalogs.get(language);
  if (cached) return cached;
  documentCache ??= JSON.parse(readFileSync(TEMPLATES_PATH, 'utf8')) as TemplatesDocument;
  const document = documentCache;
  /** A rating's scale words, or a choice's options keyed from 1. */
  const labelsOf = (item: { scale?: string; options?: string }) => {
    const scale = item.scale ? document.scales[item.scale] : undefined;
    if (scale) return scale.labels[language].map((label, index) => ({ value: scale.min + index, label }));
    return (item.options ? document.choices?.[item.options]?.[language] ?? [] : []).map((label, index) => ({ value: index + 1, label }));
  };
  const unitOf = (unit: string | undefined) => (unit === undefined ? null : (document.units[unit]?.[language] ?? unit));
  const logOf = (log: NonNullable<TemplatesDocument['readyLogs']>[number]) => ({
    key: log.key, name: log.name[language], icon: log.icon,
    fields: log.fields.map((field) => {
      const scale = field.scale ? document.scales[field.scale] : undefined;
      return {
        key: field.key, name: field.name[language], type: field.type, minValue: scale?.min ?? field.min ?? null, maxValue: scale?.max ?? field.max ?? null,
        unit: unitOf(field.unit), labels: labelsOf(field),
      };
    }),
  });
  const catalog: Catalog = {
    version: document.version,
    areas: document.areas.map((area) => ({
      key: area.key, name: area.name[language], icon: area.icon, color: area.color, description: area.description[language],
      subAreas: (area.subAreas ?? []).map((subArea) => ({ key: subArea.key, name: subArea.name[language] })),
      metrics: area.metrics.map((metric) => {
        const scale = metric.scale ? document.scales[metric.scale] : undefined;
        return {
          key: metric.key, name: metric.name[language], helpText: metric.help?.[language] ?? null, subArea: metric.subArea ?? null,
          type: metric.type, frequency: metric.frequency, direction: metric.direction,
          minValue: scale?.min ?? metric.min ?? null, maxValue: scale?.max ?? metric.max ?? null,
          unit: metric.type === 'duration' ? (metric.unit ?? null) : unitOf(metric.unit),
          labels: labelsOf(metric),
          scale: scale?.name[language] ?? null,
          formula: metric.formula?.replaceAll(FORMULA_KEY, (_match, key: string) => `[${(area.metrics.find((item) => item.key === key)?.name[language] ?? key).replaceAll(']', ']]')}]`) ?? null,
          inputs: [...new Set([...(metric.formula ?? '').matchAll(FORMULA_KEY)].map((match) => match[1]!))],
          log: metric.log ? logSourceOf(document, metric.log, language) : null,
          plannedDays: metric.plan ?? [],
        };
      }),
      logs: (area.logs ?? []).map(logOf),
    })),
    readyLogs: [...document.areas.flatMap((area) => area.logs ?? []), ...(document.readyLogs ?? [])].map(logOf),
    templates: document.templates.map((template) => ({
      key: template.key, name: template.name[language], icon: template.icon, description: template.description[language],
      areas: template.areas.map((choice) => {
        const area = document.areas.find((item) => item.key === choice.area);
        return {
          key: choice.area,
          metrics: choice.metrics ?? area?.metrics.map((metric) => metric.key) ?? [],
          logs: choice.logs ?? (choice.metrics === undefined ? (area?.logs ?? []).map((log) => log.key) : []),
        };
      }),
    })),
  };
  catalogs.set(language, catalog);
  return catalog;
}

/** A log metric's log by its names in one language (slice 10). */
function logSourceOf(document: TemplatesDocument, source: { area: string; log: string; field?: string }, language: Language) {
  const area = document.areas.find((item) => item.key === source.area);
  const log = area?.logs?.find((item) => item.key === source.log);
  const field = log?.fields.find((item) => item.key === source.field);
  return { area: area?.name[language] ?? source.area, log: log?.name[language] ?? source.log, field: source.field ? field?.name[language] ?? source.field : null };
}

const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const nextPosition = (items: readonly { position: number }[]) => Math.max(-1, ...items.map((item) => item.position)) + 1;

/** Applies a choice as the API does: in the catalogue's order, merging by name, refusing what would pass a limit. */
function applyTemplate(life: MockLifeState, body: Schemas['ApplyLifeTemplateDto']): Schemas['LifeTemplateApplyResponseDto'] | 'LIFE_TEMPLATE_UNKNOWN' | 'LIFE_AREA_LIMIT_REACHED' {
  const catalog = mockLifeTemplates(body.language);
  const known = (choice: Schemas['ApplyLifeTemplateAreaDto']) => catalog.areas.some((area) => area.key === choice.key
    && choice.metrics.every((key) => area.metrics.some((metric) => metric.key === key))
    && (choice.logs ?? []).every((key) => area.logs.some((log) => log.key === key)));
  if (body.areas.some((choice) => !known(choice))) {
    return 'LIFE_TEMPLATE_UNKNOWN';
  }
  const chosen = catalog.areas.filter((area) => body.areas.some((choice) => choice.key === area.key));
  if (life.areas.length + chosen.filter((area) => !life.areas.some((item) => sameName(item.name, area.name))).length > MOCK_LIFE_LIMITS.areas) return 'LIFE_AREA_LIMIT_REACHED';
  const result = { areaIds: [] as number[], subAreaIds: [] as number[], metricIds: [] as number[], scaleIds: [] as number[], logIds: [] as number[], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };
  /** The writer's preset a template rating follows: theirs of the same name and range, or a new one. */
  const presetFor = (name: string, minValue: number | null, maxValue: number | null, labels: Schemas['LifeMetricLabelDto'][]) => {
    const existing = life.scales.find((scale) => sameName(scale.name, name));
    if (existing) return existing.minValue === minValue && existing.maxValue === maxValue ? existing : null;
    if (life.scales.length >= MOCK_LIFE_SCALE_LIMIT || minValue === null || maxValue === null) return null;
    const created = { id: nextId(life.scales), name, minValue, maxValue, labels };
    life.scales.push(created);
    result.scaleIds.push(created.id);
    return created;
  };
  const now = new Date().toISOString();
  // Log metrics come last, once every chosen area has its logs (slice 10)
  const fedLater: { metric: MockLifeMetric; source: { area: string; log: string; field: string | null } | null }[] = [];
  for (const area of chosen) {
    const choices = body.areas.filter((choice) => choice.key === area.key);
    let target = life.areas.find((item) => sameName(item.name, area.name));
    if (target) result.keptAreas += 1;
    else {
      target = {
        id: nextId(life.areas), name: area.name, icon: area.icon, color: area.color, description: area.description, position: nextPosition(life.areas),
        startsOn: null, endsOn: null, eraId: null, archived: false, createdAt: now, updatedAt: now,
      };
      life.areas.push(target);
      result.areaIds.push(target.id);
    }
    const areaId = target.id;
    // A chosen formula brings the metrics it reads
    const keys = new Set(choices.flatMap((choice) => choice.metrics));
    for (const metric of area.metrics) if (keys.has(metric.key)) metric.inputs.forEach((key) => keys.add(key));
    const drafts = [
      ...area.metrics.filter((metric) => keys.has(metric.key)).sort((left, right) => Number(left.type === 'formula') - Number(right.type === 'formula'))
        .map((metric) => ({ ...metric, subArea: area.subAreas.find((subArea) => subArea.key === metric.subArea)?.name ?? null })),
      ...choices.flatMap((choice) => choice.newMetrics ?? []).map((metric) => ({
        ...metric, name: metric.name.trim(), subArea: null, helpText: null, direction: 'higher' as const,
        minValue: metric.type === 'rating' ? 1 : null, maxValue: metric.type === 'rating' ? 5 : null, unit: null, labels: [], scale: null,
      })),
    ];
    for (const draft of drafts) {
      const siblings = life.metrics.filter((metric) => metric.areaId === areaId);
      if (siblings.some((metric) => sameName(metric.name, draft.name))) {
        result.keptMetrics += 1;
        continue;
      }
      let subAreaId: number | null = null;
      if (draft.subArea) {
        let subArea = life.subAreas.find((item) => item.areaId === areaId && sameName(item.name, draft.subArea!));
        if (!subArea) {
          subArea = { id: nextId(life.subAreas), areaId, name: draft.subArea, position: nextPosition(life.subAreas.filter((item) => item.areaId === areaId)) };
          life.subAreas.push(subArea);
          result.subAreaIds.push(subArea.id);
        }
        subAreaId = subArea.id;
      }
      const preset = draft.scale ? presetFor(draft.scale, draft.minValue, draft.maxValue, draft.labels) : null;
      const metric: MockLifeMetric = {
        id: nextId(life.metrics), areaId, subAreaId, name: draft.name, helpText: draft.helpText, type: draft.type, frequency: draft.frequency,
        direction: draft.direction, minValue: draft.minValue, maxValue: draft.maxValue, unit: draft.unit, labels: preset?.labels ?? draft.labels,
        scaleId: preset?.id ?? null, startsOn: null, endsOn: null, eraId: null, replacesMetricId: null,
        position: nextPosition(siblings), archived: false,
        formula: 'formula' in draft && draft.formula ? mockStoredFormula(life, areaId, draft.formula) : null,
        plannedDays: 'plannedDays' in draft ? draft.plannedDays : [],
        checkIn: draft.type !== 'formula',
      };
      if (draft.type === 'log') {
        fedLater.push({ metric, source: 'log' in draft ? draft.log : null });
        continue;
      }
      life.metrics.push(metric);
      result.metricIds.push(metric.id);
    }
    for (const log of area.logs.filter((item) => choices.some((choice) => (choice.logs ?? []).includes(item.key)))) {
      const siblings = life.logs.filter((item) => item.areaId === areaId);
      if (siblings.some((item) => sameName(item.name, log.name))) {
        result.keptLogs += 1;
        continue;
      }
      if (siblings.length >= MOCK_LIFE_LOG_LIMITS.logs) continue;
      const created = { id: nextId(life.logs), areaId, name: log.name, icon: log.icon, position: nextPosition(siblings), archived: false };
      life.logs.push(created);
      for (const [position, field] of log.fields.entries()) {
        life.logFields.push({ id: nextId(life.logFields), logId: created.id, name: field.name, type: field.type, minValue: field.minValue, maxValue: field.maxValue, unit: field.unit, labels: field.labels, position });
      }
      result.logIds.push(created.id);
    }
  }
  for (const { metric: pending, source } of fedLater) {
    // The writer's log of the template's names, wherever it came from, or a number typed in without it
    const area = life.areas.find((item) => sameName(item.name, source?.area ?? ''));
    const log = life.logs.find((item) => item.areaId === area?.id && sameName(item.name, source?.log ?? ''));
    const field = life.logFields.find((item) => item.logId === log?.id && sameName(item.name, source?.field ?? ''));
    const fed = Boolean(log && (!source?.field || field));
    const metric: MockLifeMetric = {
      ...pending, id: nextId(life.metrics), type: fed ? 'log' : 'number', helpText: fed ? pending.helpText : null, minValue: null, maxValue: null,
      logId: fed ? log!.id : null, logFieldId: fed && source?.field ? field!.id : null, checkIn: !fed,
    };
    life.metrics.push(metric);
    result.metricIds.push(metric.id);
  }
  return result;
}

/** Takes back what was created and is still empty: metrics without values and logs without items, then sub-areas and areas left with none. */
function undoTemplate(life: MockLifeState, body: Schemas['LifeTemplateAddedDto']): Schemas['LifeTemplateUndoResponseDto'] {
  const hasValues = (id: number) => life.values.some((value) => value.metricId === id);
  const requestedLogs = life.logs.filter((log) => (body.logIds ?? []).includes(log.id));
  const emptyLogs = requestedLogs.filter((log) => !life.logItems.some((item) => item.logId === log.id)).map((log) => log.id);
  removeMockLogs(life, emptyLogs);
  const requested = life.metrics.filter((metric) => body.metricIds.includes(metric.id));
  const removable = new Set(requested.filter((metric) => !hasValues(metric.id)).map((metric) => metric.id));
  life.metrics = life.metrics.filter((metric) => !removable.has(metric.id));
  const subAreas = new Set(life.subAreas.filter((subArea) => body.subAreaIds.includes(subArea.id) && !life.metrics.some((metric) => metric.subAreaId === subArea.id)).map((subArea) => subArea.id));
  life.subAreas = life.subAreas.filter((subArea) => !subAreas.has(subArea.id));
  const areas = new Set(life.areas.filter((area) => body.areaIds.includes(area.id)
    && !life.metrics.some((metric) => metric.areaId === area.id) && !life.subAreas.some((subArea) => subArea.areaId === area.id)
    && !life.logs.some((log) => log.areaId === area.id)).map((area) => area.id));
  life.areas = life.areas.filter((area) => !areas.has(area.id));
  const scales = new Set(life.scales.filter((scale) => (body.scaleIds ?? []).includes(scale.id) && !life.metrics.some((metric) => metric.scaleId === scale.id)).map((scale) => scale.id));
  life.scales = life.scales.filter((scale) => !scales.has(scale.id));
  return {
    removedAreas: areas.size, removedSubAreas: subAreas.size, removedMetrics: removable.size, removedScales: scales.size, removedLogs: emptyLogs.length,
    keptMetrics: requested.length - removable.size, keptLogs: requestedLogs.length - emptyLogs.length,
  };
}

/** `/api/life/templates`, `/apply` and `/undo` as the API answers them, over the mock writer's Life tracking. */
export async function handleLifeTemplateRoutes({ route, request, pathname, url, state }: RouteContext): Promise<boolean> {
  const method = request.method();
  if (method === 'GET' && pathname === '/api/life/templates') {
    const language = (url.searchParams.get('language') ?? 'en') as Language;
    await fulfillJson(route, mockLifeTemplates(language));
    return true;
  }
  if (method === 'POST' && pathname === '/api/life/templates/apply') {
    const result = applyTemplate(state.life, request.postDataJSON() as Schemas['ApplyLifeTemplateDto']);
    if (typeof result === 'string') await fulfillApiError(route, 400, result, 'The template cannot be applied');
    else await fulfillJson(route, result);
    return true;
  }
  if (method === 'POST' && pathname === '/api/life/templates/ready-log') {
    const body = request.postDataJSON() as Schemas['AddLifeReadyLogDto'];
    const log = mockLifeTemplates(body.language as Language).readyLogs.find((each) => each.key === body.key);
    const area = state.life.areas.find((each) => each.id === body.areaId);
    if (!log) await fulfillApiError(route, 400, 'LIFE_TEMPLATE_UNKNOWN', 'No ready-made log of this key');
    else if (!area) await fulfillApiError(route, 404, 'LIFE_AREA_NOT_FOUND', 'Life area not found');
    else await fulfillJson(route, mockImportTemplateFile(state.life, {
      format: 'thoughty-life-template', version: 1,
      areas: [{ name: area.name, icon: area.icon, color: area.color, description: area.description, subAreas: [], metrics: [], logs: [{ name: log.name, icon: log.icon, fields: log.fields }] }],
    }, new Date().toISOString()));
    return true;
  }
  if (pathname === '/api/life/templates/file') {
    if (method === 'GET') {
      const areaId = url.searchParams.get('areaId');
      const logId = url.searchParams.get('logId');
      const file = mockTemplateFile(state.life, areaId === null ? null : Number(areaId), logId === null ? null : Number(logId));
      if (file) await fulfillJson(route, file);
      else await fulfillApiError(route, 404, logId !== null ? 'LIFE_LOG_NOT_FOUND' : 'LIFE_AREA_NOT_FOUND', logId !== null ? 'Log not found' : 'Life area not found');
      return true;
    }
    const body = request.postDataJSON() as Schemas['LifeTemplateFileDto'];
    if (body?.format !== 'thoughty-life-template') await fulfillApiError(route, 400, 'VALIDATION_FAILED', 'format must be thoughty-life-template');
    else await fulfillJson(route, mockImportTemplateFile(state.life, body, new Date().toISOString()));
    return true;
  }
  if (method === 'POST' && pathname === '/api/life/templates/undo') {
    await fulfillJson(route, undoTemplate(state.life, request.postDataJSON() as Schemas['LifeTemplateAddedDto']));
    return true;
  }
  return false;
}
