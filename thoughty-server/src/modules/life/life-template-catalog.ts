import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetricDirection, LifeMetricLabel } from '@/database/entities';
import { APP_LANGUAGES, type AppLanguage } from '@/modules/config/dto/config.dto';
import type { LifeLogFieldApiType } from './dto/life-logs.dto';
import { LIFE_FIXED_SCALES, type LifeMetricApiFrequency, type LifeMetricApiType } from './dto/life-metrics.dto';
import { lifeFormulaName } from './life-formula';
import catalogDocument from './templates/life-templates.json';

/** The languages a template is written in: the interface languages. */
export const LIFE_TEMPLATE_LANGUAGES = APP_LANGUAGES;
export type LifeTemplateLanguage = AppLanguage;

type Localized = Record<LifeTemplateLanguage, string>;

/** A shared rating scale of the catalogue: its name, range and one word per value, in each language. */
interface CatalogScale {
  name: Localized;
  min: number;
  max: number;
  labels: Record<LifeTemplateLanguage, string[]>;
}

interface CatalogMetric {
  key: string;
  subArea?: string;
  type: LifeMetricApiType;
  frequency: LifeMetricApiFrequency;
  direction: LifeMetricDirection;
  /** A rating's scale, by key. */
  scale?: string;
  /** A choice's options, by key of the catalogue's `choices`. */
  options?: string;
  /** A number's or a duration's range. */
  min?: number;
  max?: number;
  /**
   * A number's unit: a key of the catalogue's `units` (written in each language), or the unit itself (`kg`). A
   * duration's unit of time, as the API names it (`days`).
   */
  unit?: string;
  name: Localized;
  help?: Localized;
  /** A formula's formula, with the area's metrics by key in braces (`ratio({savings}, {income}) * 100`). */
  formula?: string;
  /** A log metric's log, by the keys of its area, the log and the field summed (none to count the items). */
  log?: { area: string; log: string; field?: string };
  /** The days of the week a typical week plans it on (1 for Monday to 7 for Sunday), such as a workout program's. */
  plan?: number[];
}

/** A field of a catalogue log: its type, with a rating's scale, a choice's options or an amount's range and currency, as metrics have them. */
interface CatalogLogField {
  key: string;
  type: LifeLogFieldApiType;
  scale?: string;
  options?: string;
  min?: number;
  max?: number;
  unit?: string;
  name: Localized;
}

/** A ready-made log (slice 6): trips, books, purchases, with their fields. */
interface CatalogLog {
  key: string;
  icon: string;
  name: Localized;
  fields: CatalogLogField[];
}

interface CatalogArea {
  key: string;
  icon: string;
  color: string;
  name: Localized;
  description: Localized;
  subAreas?: { key: string; name: Localized }[];
  metrics: CatalogMetric[];
  logs?: CatalogLog[];
}

interface CatalogTemplate {
  key: string;
  icon: string;
  name: Localized;
  description: Localized;
  /**
   * Its areas, each with the keys of its metrics and logs: every metric and log of the area when `metrics` is left out;
   * with `metrics` given, only the logs listed in `logs`.
   */
  areas: { area: string; metrics?: string[]; logs?: string[] }[];
}

/**
 * The setup templates (ADR 0029 › Templates): one versioned JSON document in the code (`templates/life-templates.json`),
 * holding a catalogue of areas with their sub-areas and metrics, and the templates, each a choice of those areas and
 * metrics. Templates hold definitions only, never values. `life-template-catalog.spec.ts` checks the document.
 */
export interface LifeTemplateCatalog {
  version: number;
  scales: Record<string, CatalogScale>;
  units: Record<string, Localized>;
  /** The options of choice metrics, in each language, in their order. */
  choices?: Record<string, Record<LifeTemplateLanguage, string[]>>;
  areas: CatalogArea[];
  /** Ready-made logs of no area, added to an area one at a time (`LifeTemplatesService.addReadyLog`). */
  readyLogs?: CatalogLog[];
  templates: CatalogTemplate[];
}

export const LIFE_TEMPLATE_CATALOG = catalogDocument as LifeTemplateCatalog;

/** A catalogue metric in one language, as the API shows it and as it is created. */
export interface LifeTemplateMetric {
  key: string;
  name: string;
  helpText: string | null;
  subArea: string | null;
  type: CatalogMetric['type'];
  frequency: CatalogMetric['frequency'];
  direction: LifeMetricDirection;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  labels: LifeMetricLabel[];
  /** A rating's shared scale, by its name in this language: the writer's scale preset it follows once applied. */
  scale: string | null;
  /** A formula's formula, with the metrics it reads by their names in this language (`[Savings]`); null for another type. */
  formula: string | null;
  /** The keys of the area's metrics a formula reads. */
  inputs: string[];
  /** A log metric's log, by the names in this language of its area, the log and the field summed; null for another type. */
  log: { area: string; log: string; field: string | null } | null;
  /** The days of the week its typical week plans it on (1 for Monday to 7 for Sunday); empty for none. */
  plannedDays: number[];
}

/** A catalogue log's field in one language, as the API shows it and as it is created. */
export interface LifeTemplateLogField {
  key: string;
  name: string;
  type: LifeLogFieldApiType;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  labels: LifeMetricLabel[];
}

/** A catalogue log in one language. */
export interface LifeTemplateLog {
  key: string;
  name: string;
  icon: string;
  fields: LifeTemplateLogField[];
}

export interface LifeTemplateArea {
  key: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  subAreas: { key: string; name: string }[];
  metrics: LifeTemplateMetric[];
  logs: LifeTemplateLog[];
}

export interface LifeTemplate {
  key: string;
  name: string;
  icon: string;
  description: string;
  areas: LifeTemplateAreaChoice[];
}

/** An area of the catalogue and the keys of the metrics and logs chosen in it (no log when `logs` is left out). */
export interface LifeTemplateAreaChoice {
  key: string;
  metrics: string[];
  logs?: string[];
}

export interface LocalizedLifeTemplateCatalog {
  version: number;
  areas: LifeTemplateArea[];
  /** Every ready-made log an area can take on its own: those of the catalogue's areas, then those of none. */
  readyLogs: LifeTemplateLog[];
  templates: LifeTemplate[];
}

/** A metric's or a field's words: a rating's scale labels, or a choice's options keyed from 1. */
function labelsOf(catalog: LifeTemplateCatalog, metric: Pick<CatalogMetric, 'scale' | 'options'>, language: LifeTemplateLanguage): LifeMetricLabel[] {
  const scale = metric.scale === undefined ? undefined : catalog.scales[metric.scale];
  if (scale) return scale.labels[language].map((label, index) => ({ value: scale.min + index, label }));
  const options = metric.options === undefined ? undefined : catalog.choices?.[metric.options]?.[language];
  return (options ?? []).map((label, index) => ({ value: index + 1, label }));
}

/** The keys of the metrics a catalogue formula reads, each once, in order. */
const FORMULA_KEY = /\{([a-z0-9-]+)\}/g;
export const catalogFormulaInputs = (formula: string | undefined): string[] => [...new Set([...(formula ?? '').matchAll(FORMULA_KEY)].map((match) => match[1]!))];

function localizeMetric(catalog: LifeTemplateCatalog, area: CatalogArea, metric: CatalogMetric, language: LifeTemplateLanguage): LifeTemplateMetric {
  const scale = metric.scale === undefined ? undefined : catalog.scales[metric.scale];
  const fixed = metric.type === 'boolean' || metric.type === 'frequency' || metric.type === 'trend' ? LIFE_FIXED_SCALES[metric.type] : undefined;
  let unit = metric.unit ?? null;
  if (unit !== null && metric.type !== 'duration') unit = catalog.units[unit]?.[language] ?? unit;
  return {
    key: metric.key,
    name: metric.name[language],
    helpText: metric.help?.[language] ?? null,
    subArea: metric.subArea ?? null,
    type: metric.type,
    frequency: metric.frequency,
    direction: metric.direction,
    minValue: scale?.min ?? fixed?.min ?? metric.min ?? null,
    maxValue: scale?.max ?? fixed?.max ?? metric.max ?? null,
    unit,
    labels: labelsOf(catalog, metric, language),
    scale: scale?.name[language] ?? null,
    formula: metric.formula === undefined
      ? null
      : metric.formula.replaceAll(FORMULA_KEY, (_match, key: string) => lifeFormulaName(area.metrics.find((input) => input.key === key)?.name[language] ?? key)),
    inputs: catalogFormulaInputs(metric.formula),
    log: metric.log === undefined ? null : localizeLogSource(catalog, metric.log, language),
    plannedDays: metric.plan ?? [],
  };
}

/** A log metric's log, by its names in one language (the keys themselves for a log the catalogue lacks, which its spec refuses). */
function localizeLogSource(catalog: LifeTemplateCatalog, source: NonNullable<CatalogMetric['log']>, language: LifeTemplateLanguage): NonNullable<LifeTemplateMetric['log']> {
  const area = catalog.areas.find((item) => item.key === source.area);
  const log = area?.logs?.find((item) => item.key === source.log);
  const field = source.field === undefined ? undefined : log?.fields.find((item) => item.key === source.field);
  return {
    area: area?.name[language] ?? source.area,
    log: log?.name[language] ?? source.log,
    field: source.field === undefined ? null : field?.name[language] ?? source.field,
  };
}

/** A log field in one language: a rating's scale, a choice's options, an amount's currency in the language's money. */
function localizeField(catalog: LifeTemplateCatalog, field: CatalogLogField, language: LifeTemplateLanguage): LifeTemplateLogField {
  const scale = field.scale === undefined ? undefined : catalog.scales[field.scale];
  const unit = field.unit === undefined ? null : catalog.units[field.unit]?.[language] ?? field.unit;
  return {
    key: field.key,
    name: field.name[language],
    type: field.type,
    minValue: scale?.min ?? field.min ?? null,
    maxValue: scale?.max ?? field.max ?? null,
    unit,
    labels: labelsOf(catalog, field, language),
  };
}

/** The catalogue in one language: every area with its sub-areas, metrics and logs, and every template's choice of them. */
export function localizeLifeTemplates(
  language: LifeTemplateLanguage,
  catalog: LifeTemplateCatalog = LIFE_TEMPLATE_CATALOG,
): LocalizedLifeTemplateCatalog {
  const areas = catalog.areas.map((area) => ({
    key: area.key,
    name: area.name[language],
    icon: area.icon,
    color: area.color,
    description: area.description[language],
    subAreas: (area.subAreas ?? []).map((subArea) => ({ key: subArea.key, name: subArea.name[language] })),
    metrics: area.metrics.map((metric) => localizeMetric(catalog, area, metric, language)),
    logs: (area.logs ?? []).map((log) => localizeLog(catalog, log, language)),
  }));
  const templates = catalog.templates.map((template) => ({
    key: template.key,
    name: template.name[language],
    icon: template.icon,
    description: template.description[language],
    areas: template.areas.map((choice) => {
      const area = catalog.areas.find((item) => item.key === choice.area);
      const whole = choice.metrics === undefined;
      return {
        key: choice.area,
        metrics: choice.metrics ?? area?.metrics.map((metric) => metric.key) ?? [],
        logs: choice.logs ?? (whole ? (area?.logs ?? []).map((log) => log.key) : []),
      };
    }),
  }));
  const readyLogs = [...areas.flatMap((area) => area.logs), ...(catalog.readyLogs ?? []).map((log) => localizeLog(catalog, log, language))];
  return { version: catalog.version, areas, readyLogs, templates };
}

function localizeLog(catalog: LifeTemplateCatalog, log: CatalogLog, language: LifeTemplateLanguage): LifeTemplateLog {
  return { key: log.key, name: log.name[language], icon: log.icon, fields: log.fields.map((field) => localizeField(catalog, field, language)) };
}

const unknown = (what: string) => apiError(BadRequestException, 'LIFE_TEMPLATE_UNKNOWN', `No ${what} of this name in the templates`);

/**
 * The areas of a choice, in the catalogue's order, each holding only the metrics and logs chosen (in the catalogue's
 * order, each once), with the metrics a chosen formula reads. An area, a metric or a log the catalogue does not have is
 * refused (`400 LIFE_TEMPLATE_UNKNOWN`).
 */
export function chooseLifeTemplateAreas(
  catalog: LocalizedLifeTemplateCatalog,
  choices: readonly LifeTemplateAreaChoice[],
): LifeTemplateArea[] {
  const chosen = new Map<string, { metrics: Set<string>; logs: Set<string> }>();
  for (const choice of choices) {
    const area = catalog.areas.find((item) => item.key === choice.key);
    if (!area) throw unknown('area');
    const picked = chosen.get(area.key) ?? { metrics: new Set<string>(), logs: new Set<string>() };
    const pending = [...choice.metrics];
    while (pending.length > 0) {
      const key = pending.pop()!;
      const metric = area.metrics.find((item) => item.key === key);
      if (!metric) throw unknown('metric');
      if (picked.metrics.has(key)) continue;
      picked.metrics.add(key);
      pending.push(...metric.inputs);
    }
    for (const key of choice.logs ?? []) {
      if (!area.logs.some((log) => log.key === key)) throw unknown('log');
      picked.logs.add(key);
    }
    chosen.set(area.key, picked);
  }
  return catalog.areas
    .filter((area) => chosen.has(area.key))
    .map((area) => ({
      ...area,
      metrics: area.metrics.filter((metric) => chosen.get(area.key)!.metrics.has(metric.key)),
      logs: area.logs.filter((log) => chosen.get(area.key)!.logs.has(log.key)),
    }));
}

/** A template's choice of areas, metrics and logs, by its key (`400 LIFE_TEMPLATE_UNKNOWN` for another). */
export function lifeTemplateChoices(catalog: LocalizedLifeTemplateCatalog, templateKey: string): LifeTemplateAreaChoice[] {
  const template = catalog.templates.find((item) => item.key === templateKey);
  if (!template) throw unknown('template');
  return template.areas;
}
