import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetricDirection, LifeMetricLabel } from '@/database/entities';
import { APP_LANGUAGES, type AppLanguage } from '@/modules/config/dto/config.dto';
import { LIFE_FIXED_SCALES, type LifeMetricApiFrequency, type LifeMetricApiType } from './dto/life-metrics.dto';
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
}

interface CatalogArea {
  key: string;
  icon: string;
  color: string;
  name: Localized;
  description: Localized;
  subAreas?: { key: string; name: Localized }[];
  metrics: CatalogMetric[];
}

interface CatalogTemplate {
  key: string;
  icon: string;
  name: Localized;
  description: Localized;
  /** Its areas, each with the keys of its metrics, or every metric of the area when `metrics` is left out. */
  areas: { area: string; metrics?: string[] }[];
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
}

export interface LifeTemplateArea {
  key: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  subAreas: { key: string; name: string }[];
  metrics: LifeTemplateMetric[];
}

export interface LifeTemplate {
  key: string;
  name: string;
  icon: string;
  description: string;
  areas: LifeTemplateAreaChoice[];
}

/** An area of the catalogue and the keys of the metrics chosen in it. */
export interface LifeTemplateAreaChoice {
  key: string;
  metrics: string[];
}

export interface LocalizedLifeTemplateCatalog {
  version: number;
  areas: LifeTemplateArea[];
  templates: LifeTemplate[];
}

/** A metric's words: a rating's scale labels, or a choice's options keyed from 1. */
function labelsOf(catalog: LifeTemplateCatalog, metric: CatalogMetric, language: LifeTemplateLanguage): LifeMetricLabel[] {
  const scale = metric.scale === undefined ? undefined : catalog.scales[metric.scale];
  if (scale) return scale.labels[language].map((label, index) => ({ value: scale.min + index, label }));
  const options = metric.options === undefined ? undefined : catalog.choices?.[metric.options]?.[language];
  return (options ?? []).map((label, index) => ({ value: index + 1, label }));
}

function localizeMetric(catalog: LifeTemplateCatalog, metric: CatalogMetric, language: LifeTemplateLanguage): LifeTemplateMetric {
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
  };
}

/** The catalogue in one language: every area with its sub-areas and metrics, and every template's choice of them. */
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
    metrics: area.metrics.map((metric) => localizeMetric(catalog, metric, language)),
  }));
  const templates = catalog.templates.map((template) => ({
    key: template.key,
    name: template.name[language],
    icon: template.icon,
    description: template.description[language],
    areas: template.areas.map((choice) => ({
      key: choice.area,
      metrics: choice.metrics ?? catalog.areas.find((area) => area.key === choice.area)?.metrics.map((metric) => metric.key) ?? [],
    })),
  }));
  return { version: catalog.version, areas, templates };
}

const unknown = (what: string) => apiError(BadRequestException, 'LIFE_TEMPLATE_UNKNOWN', `No ${what} of this name in the templates`);

/**
 * The areas of a choice, in the catalogue's order, each holding only the metrics chosen (in the catalogue's order, each
 * once). An area or a metric the catalogue does not have is refused (`400 LIFE_TEMPLATE_UNKNOWN`).
 */
export function chooseLifeTemplateAreas(
  catalog: LocalizedLifeTemplateCatalog,
  choices: readonly LifeTemplateAreaChoice[],
): LifeTemplateArea[] {
  const chosen = new Map<string, Set<string>>();
  for (const choice of choices) {
    const area = catalog.areas.find((item) => item.key === choice.key);
    if (!area) throw unknown('area');
    const metrics = chosen.get(area.key) ?? new Set<string>();
    for (const key of choice.metrics) {
      if (!area.metrics.some((metric) => metric.key === key)) throw unknown('metric');
      metrics.add(key);
    }
    chosen.set(area.key, metrics);
  }
  return catalog.areas
    .filter((area) => chosen.has(area.key))
    .map((area) => ({ ...area, metrics: area.metrics.filter((metric) => chosen.get(area.key)!.has(metric.key)) }));
}

/** A template's choice of areas and metrics, by its key (`400 LIFE_TEMPLATE_UNKNOWN` for another). */
export function lifeTemplateChoices(catalog: LocalizedLifeTemplateCatalog, templateKey: string): LifeTemplateAreaChoice[] {
  const template = catalog.templates.find((item) => item.key === templateKey);
  if (!template) throw unknown('template');
  return template.areas;
}
