import type {
  LifeTemplate,
  LifeTemplateApplication,
  LifeTemplateArea,
  LifeTemplateCatalog,
  LifeTemplateNewMetric,
} from '../../services/api';

/**
 * What the writer is choosing in the Life tracking setup: the catalogue's areas, each with the keys of its metrics
 * kept, and the metrics of their own added to each, by area key.
 */
export interface LifeSetupSelection {
  readonly metrics: Readonly<Record<string, readonly string[]>>;
  readonly added: Readonly<Record<string, readonly LifeTemplateNewMetric[]>>;
}

export const EMPTY_LIFE_SETUP: LifeSetupSelection = { metrics: {}, added: {} };

const without = <T,>(record: Readonly<Record<string, T>>, key: string): Record<string, T> => {
  const { [key]: _removed, ...rest } = record;
  return rest;
};

/** A template's areas and metrics, chosen. */
export function selectionOfTemplate(template: LifeTemplate): LifeSetupSelection {
  return { metrics: Object.fromEntries(template.areas.map((area) => [area.key, area.metrics])), added: {} };
}

/** Chooses an area with every metric it offers, or leaves it out with the metrics added to it. */
export function chooseArea(selection: LifeSetupSelection, area: LifeTemplateArea, chosen: boolean): LifeSetupSelection {
  if (!chosen) return { metrics: without(selection.metrics, area.key), added: without(selection.added, area.key) };
  return { ...selection, metrics: { ...selection.metrics, [area.key]: area.metrics.map((metric) => metric.key) } };
}

/** Keeps or leaves out one metric of a chosen area, in the catalogue's order. */
export function chooseMetric(selection: LifeSetupSelection, area: LifeTemplateArea, metricKey: string, chosen: boolean): LifeSetupSelection {
  const current = new Set(selection.metrics[area.key] ?? []);
  if (chosen) current.add(metricKey);
  else current.delete(metricKey);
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

/** How many areas and metrics (offered and the writer's own) are chosen. */
export function countSelection(selection: LifeSetupSelection): { areas: number; metrics: number } {
  const areaKeys = Object.keys(selection.metrics);
  const metrics = areaKeys.reduce((sum, key) => sum + (selection.metrics[key]?.length ?? 0) + (selection.added[key]?.length ?? 0), 0);
  return { areas: areaKeys.length, metrics };
}

/** What to send to apply the choice, in the language the catalogue is written in. */
export function applicationOf(catalog: LifeTemplateCatalog, selection: LifeSetupSelection, language: LifeTemplateApplication['language']): LifeTemplateApplication {
  return {
    language,
    areas: chosenAreas(catalog, selection).map((area) => {
      const added = selection.added[area.key] ?? [];
      return { key: area.key, metrics: [...(selection.metrics[area.key] ?? [])], ...(added.length > 0 ? { newMetrics: [...added] } : {}) };
    }),
  };
}
