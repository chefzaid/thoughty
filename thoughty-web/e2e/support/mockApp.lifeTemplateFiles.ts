import type { components } from '../../src/generated/openapi';
import type { MockLifeMetric, MockLifeState } from './mockApp.routes.life';

type Schemas = components['schemas'];

const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const nextPosition = (items: readonly { position: number }[]) => Math.max(-1, ...items.map((item) => item.position)) + 1;

/**
 * `GET /api/life/templates/file` as the API answers it over the mock writer's tracked areas (or one of them): sub-areas,
 * metrics but counters, and logs by name, without values. Formulas and log metrics are written as the mock keeps them.
 */
export function mockTemplateFile(life: MockLifeState, areaId: number | null, logId: number | null = null): Schemas['LifeTemplateFileDto'] | null {
  if (logId !== null) {
    const log = life.logs.find((each) => each.id === logId);
    const area = log ? life.areas.find((each) => each.id === log.areaId) : undefined;
    if (!log || !area) return null;
    return {
      format: 'thoughty-life-template',
      version: 1,
      areas: [{
        name: area.name,
        icon: area.icon,
        color: area.color,
        description: area.description,
        subAreas: [],
        metrics: [],
        logs: [{
          name: log.name,
          icon: log.icon,
          fields: life.logFields.filter((field) => field.logId === log.id).map(({ name, type, minValue, maxValue, unit, labels }) => ({ name, type, minValue, maxValue, unit, labels })),
        }],
      }],
    };
  }
  const areas = areaId === null ? life.areas.filter((area) => !area.archived) : life.areas.filter((area) => area.id === areaId);
  if (areaId !== null && areas.length === 0) return null;
  const byPosition = <T extends { position: number; id: number }>(list: T[]) => [...list].sort((left, right) => left.position - right.position || left.id - right.id);
  return {
    format: 'thoughty-life-template',
    version: 1,
    areas: byPosition(areas).map((area) => ({
      name: area.name,
      icon: area.icon,
      color: area.color,
      description: area.description,
      subAreas: life.subAreas.filter((subArea) => subArea.areaId === area.id).map((subArea) => subArea.name),
      metrics: byPosition(life.metrics.filter((metric) => metric.areaId === area.id && !metric.archived && metric.type !== 'counter')).map((metric) => ({
        name: metric.name,
        type: metric.type as Schemas['LifeTemplateFileMetricDto']['type'],
        frequency: metric.frequency,
        subArea: life.subAreas.find((subArea) => subArea.id === metric.subAreaId)?.name ?? null,
        helpText: metric.helpText,
        direction: metric.direction,
        minValue: metric.minValue,
        maxValue: metric.maxValue,
        unit: metric.unit,
        labels: metric.labels,
        scale: life.scales.find((scale) => scale.id === metric.scaleId)?.name ?? null,
        formula: null,
        log: null,
        plannedDays: metric.plannedDays ?? [],
      })),
      logs: byPosition(life.logs.filter((log) => log.areaId === area.id && !log.archived)).map((log) => ({
        name: log.name,
        icon: log.icon,
        fields: life.logFields.filter((field) => field.logId === log.id).map(({ name, type, minValue, maxValue, unit, labels }) => ({ name, type, minValue, maxValue, unit, labels })),
      })),
    })),
  };
}

/** `POST /api/life/templates/file`: what the writer does not have yet by name is added, as applying a template does. */
export function mockImportTemplateFile(life: MockLifeState, file: Schemas['LifeTemplateFileDto'], now: string): Schemas['LifeTemplateApplyResponseDto'] {
  const result: Schemas['LifeTemplateApplyResponseDto'] = { areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };
  for (const area of file.areas) {
    let target = life.areas.find((each) => sameName(each.name, area.name));
    if (target) result.keptAreas += 1;
    else {
      target = {
        id: nextId(life.areas), name: area.name, icon: area.icon ?? null, color: area.color ?? null, description: area.description ?? null,
        position: nextPosition(life.areas), startsOn: null, endsOn: null, eraId: null, archived: false, createdAt: now, updatedAt: now,
      };
      life.areas.push(target);
      result.areaIds.push(target.id);
    }
    const areaId = target.id;
    for (const draft of area.metrics) {
      const siblings = life.metrics.filter((metric) => metric.areaId === areaId);
      if (siblings.some((metric) => sameName(metric.name, draft.name))) {
        result.keptMetrics += 1;
        continue;
      }
      let subAreaId: number | null = null;
      if (draft.subArea) {
        let subArea = life.subAreas.find((each) => each.areaId === areaId && sameName(each.name, draft.subArea!));
        if (!subArea) {
          subArea = { id: nextId(life.subAreas), areaId, name: draft.subArea, position: nextPosition(life.subAreas.filter((each) => each.areaId === areaId)) };
          life.subAreas.push(subArea);
          result.subAreaIds.push(subArea.id);
        }
        subAreaId = subArea.id;
      }
      const metric: MockLifeMetric = {
        id: nextId(life.metrics), areaId, subAreaId, name: draft.name, helpText: draft.helpText ?? null, type: draft.type, frequency: draft.frequency,
        direction: draft.direction ?? 'higher', minValue: draft.minValue ?? null, maxValue: draft.maxValue ?? null, unit: draft.unit ?? null, labels: draft.labels ?? [],
        scaleId: null, startsOn: null, endsOn: null, eraId: null, replacesMetricId: null, position: nextPosition(siblings), archived: false,
        formula: null, plannedDays: draft.plannedDays ?? [], checkIn: draft.type !== 'formula',
      };
      life.metrics.push(metric);
      result.metricIds.push(metric.id);
    }
    for (const log of area.logs) {
      const siblings = life.logs.filter((each) => each.areaId === areaId);
      if (siblings.some((each) => sameName(each.name, log.name))) {
        result.keptLogs += 1;
        continue;
      }
      const created = { id: nextId(life.logs), areaId, name: log.name, icon: log.icon ?? null, position: nextPosition(siblings), archived: false };
      life.logs.push(created);
      for (const [position, field] of log.fields.entries()) {
        life.logFields.push({
          id: nextId(life.logFields), logId: created.id, name: field.name, type: field.type, minValue: field.minValue ?? null, maxValue: field.maxValue ?? null,
          unit: field.unit ?? null, labels: field.labels ?? [], position,
        });
      }
      result.logIds.push(created.id);
    }
  }
  return result;
}
