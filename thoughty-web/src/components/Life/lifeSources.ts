import type { LifeArea, LifeInputs, LifeLog, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';

/** Between an area's name and a metric's or a log's, when it is another area's: `[Finances › Savings]`. */
export const AREA_SEPARATOR = ' › ';

/** A log a log metric can read, named as the area's page names it: by itself in its own area, after its area elsewhere. */
export interface LifeSourceLog {
  readonly log: LifeLog;
  readonly label: string;
}

/** What an area's formulas and log metrics read across the writer's areas. */
export interface LifeSources {
  /**
   * The area's metrics by their names, then every other area's named after its area (`Finances › Savings`), so a formula
   * names another area's metric as `[Finances › Savings]`; the ids are the metrics' own.
   */
  readonly metrics: readonly LifeMetric[];
  /** Every log of the writer's, the area's own first. */
  readonly logs: readonly LifeSourceLog[];
  /** Each area of the writer's by id, for another area's dates. */
  readonly areas: ReadonlyMap<number, LifeArea>;
}

/**
 * What the area `areaId` (with its own `metrics`, as fresh as the page has them) can read: the writer's `inputs` and
 * `areas`, or only the area's own metrics while those are being read.
 */
export function lifeSources(areaId: number, metrics: readonly LifeMetric[], inputs: LifeInputs | undefined, areas: readonly LifeArea[] = []): LifeSources {
  const byId = new Map(areas.map((area) => [area.id, area]));
  const named = (areaOf: number, name: string) => (areaOf === areaId ? name : `${byId.get(areaOf)?.name ?? '?'}${AREA_SEPARATOR}${name}`);
  const others = (inputs?.metrics ?? []).filter((metric) => metric.areaId !== areaId).map((metric) => ({ ...metric, name: named(metric.areaId, metric.name) }));
  const logs = [...(inputs?.logs ?? [])].sort((left, right) => Number(left.areaId !== areaId) - Number(right.areaId !== areaId));
  return {
    metrics: [...metrics, ...others],
    logs: logs.map((log) => ({ log, label: named(log.areaId, log.name) })),
    areas: byId,
  };
}

/** The log a log metric reads, the field it sums and any category filter, as the page names them; null for another metric or one not listed. */
export function logSourceOf(
  metric: Pick<LifeMetric, 'type' | 'logId' | 'logFieldId'> & Partial<Pick<LifeMetric, 'logFilterFieldId' | 'logFilterValue'>>,
  sources: Pick<LifeSources, 'logs'>,
): { log: string; field: string | null; filter?: { field: string; value: string | null; booleanValue?: boolean } } | null {
  if (metric.type !== 'log') return null;
  const found = sources.logs.find((each) => each.log.id === metric.logId);
  if (!found) return null;
  const field = metric.logFieldId === null ? null : found.log.fields.find((each) => each.id === metric.logFieldId)?.name ?? null;
  const filterField = metric.logFilterFieldId !== null && metric.logFilterFieldId !== undefined
    ? found.log.fields.find((each) => each.id === metric.logFilterFieldId)
    : undefined;
  if (!filterField || metric.logFilterValue === null || metric.logFilterValue === undefined) {
    return { log: found.label, field };
  }
  const value = filterField.type === 'boolean'
    ? null
    : filterField.labels.find((label) => label.value === metric.logFilterValue)?.label ?? String(metric.logFilterValue);
  return {
    log: found.label,
    field,
    filter: filterField.type === 'boolean'
      ? { field: filterField.name, value: null, booleanValue: metric.logFilterValue === 1 }
      : { field: filterField.name, value },
  };
}

/** Human-readable summary of what feeds a log metric, including any category filter. */
export function logFeedSummary(
  source: NonNullable<ReturnType<typeof logSourceOf>>,
  t: TranslationFunction,
): string {
  const summary = t(source.field ? 'lifeLogFeedShownSum' : 'lifeLogFeedShownCount', { log: source.log, field: source.field ?? '' });
  if (!source.filter) return summary;
  const value = source.filter.value ?? t(source.filter.booleanValue ? 'lifeYes' : 'lifeNo');
  return t('lifeLogFeedShownFilter', { summary, field: source.filter.field, value });
}
