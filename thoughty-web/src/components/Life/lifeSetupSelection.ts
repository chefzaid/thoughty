import type {
  LifeTemplate,
  LifeTemplateApplication,
  LifeTemplateArea,
  LifeTemplateCatalog,
  LifeTemplateNewMetric,
  SuggestedLifeSetupArea,
} from '../../services/api';

/**
 * What the writer is choosing in the Life tracking setup: the catalogue's areas, each with the keys of its metrics
 * kept, the keys of its logs kept, and the metrics of their own added to each, by area key.
 */
export interface LifeSetupSelection {
  readonly metrics: Readonly<Record<string, readonly string[]>>;
  readonly logs: Readonly<Record<string, readonly string[]>>;
  readonly added: Readonly<Record<string, readonly LifeTemplateNewMetric[]>>;
}

export const EMPTY_LIFE_SETUP: LifeSetupSelection = { metrics: {}, logs: {}, added: {} };

const without = <T,>(record: Readonly<Record<string, T>>, key: string): Record<string, T> => {
  const { [key]: _removed, ...rest } = record;
  return rest;
};

/** A template's areas, metrics and logs, chosen. */
export function selectionOfTemplate(template: LifeTemplate): LifeSetupSelection {
  return {
    metrics: Object.fromEntries(template.areas.map((area) => [area.key, area.metrics])),
    logs: Object.fromEntries(template.areas.map((area) => [area.key, area.logs ?? []])),
    added: {},
  };
}

/** Converts AI-suggested catalogue areas, metrics, logs and custom metrics into a reviewable setup selection. */
export function selectionOfSuggestion(
  catalog: LifeTemplateCatalog,
  suggested: readonly SuggestedLifeSetupArea[],
): LifeSetupSelection {
  let selection: LifeSetupSelection = EMPTY_LIFE_SETUP;
  const byKey = new Map(catalog.areas.map((area) => [area.key, area]));

  for (const item of suggested) {
    const area = byKey.get(item.key);
    if (!area) continue;
    selection = {
      ...selection,
      metrics: { ...selection.metrics, [area.key]: [] },
      logs: { ...selection.logs, [area.key]: [] },
    };
    for (const metricKey of item.metrics) {
      if (area.metrics.some((metric) => metric.key === metricKey)) {
        selection = chooseMetric(selection, area, metricKey, true);
      }
    }
    for (const logKey of item.logs) {
      if (area.logs.some((log) => log.key === logKey)) {
        selection = chooseLog(selection, area, logKey, true);
      }
    }
    for (const custom of item.newMetrics) {
      const next = addOwnMetric(selection, area, {
        name: custom.name,
        type: custom.type,
        frequency: custom.frequency,
      });
      if (typeof next !== 'string') {
        selection = next;
      }
    }
  }

  return selection;
}

/** Chooses an area with every metric and log it offers, or leaves it out with the metrics added to it. */
export function chooseArea(selection: LifeSetupSelection, area: LifeTemplateArea, chosen: boolean): LifeSetupSelection {
  if (!chosen) return { metrics: without(selection.metrics, area.key), logs: without(selection.logs, area.key), added: without(selection.added, area.key) };
  return {
    ...selection,
    metrics: { ...selection.metrics, [area.key]: area.metrics.map((metric) => metric.key) },
    logs: { ...selection.logs, [area.key]: area.logs.map((log) => log.key) },
  };
}

/** Keeps or leaves out one log of a chosen area, in the catalogue's order. */
export function chooseLog(selection: LifeSetupSelection, area: LifeTemplateArea, logKey: string, chosen: boolean): LifeSetupSelection {
  const current = new Set(selection.logs[area.key] ?? []);
  if (chosen) current.add(logKey);
  else current.delete(logKey);
  return { ...selection, logs: { ...selection.logs, [area.key]: area.logs.map((log) => log.key).filter((key) => current.has(key)) } };
}

/**
 * Keeps or leaves out one metric of a chosen area, in the catalogue's order. A formula kept brings the metrics it reads,
 * and a metric left out takes the formulas reading it along (ADR 0031).
 */
export function chooseMetric(selection: LifeSetupSelection, area: LifeTemplateArea, metricKey: string, chosen: boolean): LifeSetupSelection {
  const current = new Set(selection.metrics[area.key] ?? []);
  const pending = [metricKey];
  while (pending.length > 0) {
    const key = pending.pop()!;
    if (chosen === current.has(key)) continue;
    if (chosen) current.add(key);
    else current.delete(key);
    const linked = chosen
      ? area.metrics.find((metric) => metric.key === key)?.inputs ?? []
      : area.metrics.filter((metric) => metric.inputs.includes(key)).map((metric) => metric.key);
    pending.push(...linked);
  }
  const ordered = area.metrics.map((metric) => metric.key).filter((key) => current.has(key));
  return { ...selection, metrics: { ...selection.metrics, [area.key]: ordered } };
}

/**
 * Adds a metric of the writer's own to a chosen area, or says why not (a translation key): it needs a name, and one the
 * area's metrics (offered or added) do not have, whatever the case.
 */
export function addOwnMetric(
  selection: LifeSetupSelection,
  area: LifeTemplateArea,
  metric: LifeTemplateNewMetric,
): LifeSetupSelection | 'lifeSetupOwnMetricRequired' | 'lifeSetupOwnMetricTaken' {
  const name = metric.name.trim();
  if (!name) return 'lifeSetupOwnMetricRequired';
  const added = selection.added[area.key] ?? [];
  const names = [...area.metrics.map((item) => item.name), ...added.map((item) => item.name)].map((item) => item.toLowerCase());
  if (names.includes(name.toLowerCase())) return 'lifeSetupOwnMetricTaken';
  return { ...selection, added: { ...selection.added, [area.key]: [...added, { ...metric, name }] } };
}

export function removeOwnMetric(selection: LifeSetupSelection, areaKey: string, name: string): LifeSetupSelection {
  const added = (selection.added[areaKey] ?? []).filter((item) => item.name !== name);
  return { ...selection, added: { ...selection.added, [areaKey]: added } };
}

/** The chosen areas, in the catalogue's order. */
export function chosenAreas(catalog: LifeTemplateCatalog, selection: LifeSetupSelection): LifeTemplateArea[] {
  return catalog.areas.filter((area) => selection.metrics[area.key] !== undefined);
}

/** How many areas, metrics (offered and the writer's own) and logs are chosen. */
export function countSelection(selection: LifeSetupSelection): { areas: number; metrics: number; logs: number } {
  const areaKeys = Object.keys(selection.metrics);
  const metrics = areaKeys.reduce((sum, key) => sum + (selection.metrics[key]?.length ?? 0) + (selection.added[key]?.length ?? 0), 0);
  const logs = areaKeys.reduce((sum, key) => sum + (selection.logs[key]?.length ?? 0), 0);
  return { areas: areaKeys.length, metrics, logs };
}

/** What to send to apply the choice, in the language the catalogue is written in. */
export function applicationOf(catalog: LifeTemplateCatalog, selection: LifeSetupSelection, language: LifeTemplateApplication['language']): LifeTemplateApplication {
  return {
    language,
    areas: chosenAreas(catalog, selection).map((area) => {
      const added = selection.added[area.key] ?? [];
      const logs = selection.logs[area.key] ?? [];
      return {
        key: area.key,
        metrics: [...(selection.metrics[area.key] ?? [])],
        ...(logs.length > 0 ? { logs: [...logs] } : {}),
        ...(added.length > 0 ? { newMetrics: [...added] } : {}),
      };
    }),
  };
}
