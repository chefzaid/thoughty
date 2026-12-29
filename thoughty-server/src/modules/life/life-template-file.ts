import {
  LIFE_TEMPLATE_FILE_FORMAT,
  LIFE_TEMPLATE_FILE_VERSION,
  type LifeLogResponseDto,
  type LifeMetricResponseDto,
  type LifeTemplateFileDto,
  type LifeTemplateFileMetricDto,
} from './dto';
import { lifeFormulaName } from './life-formula';
import type { LifeTemplateArea } from './life-template-catalog';

/**
 * Template files (ADR 0029 › Setup templates): a writer's areas, sub-areas, metrics and logs written by name, without
 * any value or item, to share, and a file's areas read as the catalogue's so that applying one goes exactly as applying
 * a built-in template does (merged by name, within the limits, taken back while still empty).
 */

/** An area of the writer's as a file carries it. */
export interface TemplateFileArea {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
  description: string | null;
}

/** What a file is made from: the areas chosen, and the writer's sub-areas, metrics, logs and scale presets. */
export interface TemplateFileSource {
  areas: TemplateFileArea[];
  /** Every area of the writer's, for the names a log metric's log goes by. */
  allAreas: { id: number; name: string }[];
  subAreas: { id: number; areaId: number; name: string }[];
  metrics: LifeMetricResponseDto[];
  logs: LifeLogResponseDto[];
  scales: { id: number; name: string }[];
}

const byPosition = <T extends { position: number; id: number }>(list: T[]) => [...list].sort((left, right) => left.position - right.position || left.id - right.id);

/** A stored formula (`{12}`) with each metric by its name, or null when one it reads is not of the same area. */
function formulaByNames(formula: string, areaMetrics: readonly LifeMetricResponseDto[]): string | null {
  let foreign = false;
  const named = formula.replaceAll(/\{(\d+)\}/g, (_match, id: string) => {
    const metric = areaMetrics.find((each) => each.id === Number(id));
    if (!metric) foreign = true;
    return lifeFormulaName(metric?.name ?? '?');
  });
  return foreign ? null : named;
}

/** One metric as the file writes it; a formula reading another area's metrics is kept as a number, typed in. */
function fileMetric(metric: LifeMetricResponseDto, areaMetrics: readonly LifeMetricResponseDto[], source: TemplateFileSource): LifeTemplateFileMetricDto {
  const formula = metric.type === 'formula' && metric.formula ? formulaByNames(metric.formula, areaMetrics) : null;
  const log = metric.type === 'log' ? source.logs.find((each) => each.id === metric.logId) : undefined;
  const logArea = log ? source.allAreas.find((each) => each.id === log.areaId) : undefined;
  const type = (metric.type === 'formula' && formula === null) || (metric.type === 'log' && !logArea) ? 'number' : metric.type;
  return {
    name: metric.name,
    type: type as LifeTemplateFileMetricDto['type'],
    frequency: metric.frequency,
    subArea: source.subAreas.find((each) => each.id === metric.subAreaId)?.name ?? null,
    helpText: metric.helpText,
    direction: metric.direction,
    minValue: metric.minValue,
    maxValue: metric.maxValue,
    unit: metric.unit,
    labels: metric.labels,
    scale: source.scales.find((each) => each.id === metric.scaleId)?.name ?? null,
    formula: type === 'formula' ? formula : null,
    log: type === 'log' && log && logArea
      ? { area: logArea.name, log: log.name, field: log.fields.find((field) => field.id === metric.logFieldId)?.name ?? null }
      : null,
    plannedDays: metric.plannedDays,
  };
}

function fileLog(log: LifeLogResponseDto) {
  return {
    name: log.name,
    icon: log.icon,
    fields: byPosition([...log.fields]).map(({ name, type, minValue, maxValue, unit, labels }) => ({ name, type, minValue, maxValue, unit, labels })),
  };
}

/** A template file holding a single log (with its fields) inside its parent area, without metrics or items. */
export function buildLogTemplateFile(area: TemplateFileArea, log: LifeLogResponseDto): LifeTemplateFileDto {
  return {
    format: LIFE_TEMPLATE_FILE_FORMAT,
    version: LIFE_TEMPLATE_FILE_VERSION,
    areas: [{
      name: area.name,
      icon: area.icon,
      color: area.color,
      description: area.description,
      subAreas: [],
      metrics: [],
      logs: [fileLog(log)],
    }],
  };
}

/** The file of the areas chosen: their tracked sub-areas, metrics (counters left out) and logs, in their order. */
export function buildTemplateFile(source: TemplateFileSource): LifeTemplateFileDto {
  return {
    format: LIFE_TEMPLATE_FILE_FORMAT,
    version: LIFE_TEMPLATE_FILE_VERSION,
    areas: source.areas.map((area) => {
      const areaMetrics = byPosition(source.metrics.filter((metric) => metric.areaId === area.id && !metric.archived));
      return {
        name: area.name,
        icon: area.icon,
        color: area.color,
        description: area.description,
        subAreas: source.subAreas.filter((subArea) => subArea.areaId === area.id).map((subArea) => subArea.name),
        metrics: areaMetrics.filter((metric) => metric.type !== 'counter').map((metric) => fileMetric(metric, areaMetrics, source)),
        logs: byPosition(source.logs.filter((log) => log.areaId === area.id && !log.archived)).map(fileLog),
      };
    }),
  };
}

/** A file's areas as the catalogue's: keys from their place, sub-areas keyed by their names (a metric's own included). */
export function templateFileAreas(file: LifeTemplateFileDto): LifeTemplateArea[] {
  return file.areas.map((area, index) => {
    const subAreas = [...new Set([...area.subAreas, ...area.metrics.flatMap((metric) => (metric.subArea ? [metric.subArea] : []))])];
    return {
      key: `file-${index}`,
      name: area.name,
      icon: area.icon ?? '',
      color: area.color ?? '',
      description: area.description ?? '',
      subAreas: subAreas.map((name) => ({ key: name, name })),
      metrics: area.metrics.map((metric, metricIndex) => ({
        key: `metric-${metricIndex}`,
        name: metric.name,
        helpText: metric.helpText ?? null,
        subArea: metric.subArea ?? null,
        type: metric.type,
        frequency: metric.frequency,
        direction: metric.direction ?? 'higher',
        minValue: metric.minValue ?? null,
        maxValue: metric.maxValue ?? null,
        unit: metric.unit ?? null,
        labels: metric.labels ?? [],
        scale: metric.scale ?? null,
        formula: metric.formula ?? null,
        inputs: [],
        log: metric.log ?? null,
        plannedDays: metric.plannedDays ?? [],
      })),
      logs: area.logs.map((log, logIndex) => ({
        key: `log-${logIndex}`,
        name: log.name,
        icon: log.icon ?? '',
        fields: log.fields.map((field, fieldIndex) => ({
          key: `field-${fieldIndex}`,
          name: field.name,
          type: field.type,
          minValue: field.minValue ?? null,
          maxValue: field.maxValue ?? null,
          unit: field.unit ?? null,
          labels: field.labels ?? [],
        })),
      })),
    };
  });
}
