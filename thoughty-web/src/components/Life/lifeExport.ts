import type { LifeArea, LifeLog, LifeLogItem, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { toDelimited } from '../../utils/delimitedText';
import { buildXlsxWorkbook } from '../../utils/xlsxWriter';
import { lifeCellText, type LifeWords } from './lifeCells';
import { fieldValueText, LIFE_LOG_STATUS_KEYS, valueOf } from './lifeLogs';

/**
 * Life tracking's own export (ADR 0029 › Privacy, the data download and account erase): the values of the areas chosen
 * as a CSV the spreadsheet import reads back (a value per row: its area, metric, period and value as the grids write
 * it), their log items as a CSV, and everything, the definitions with them, as JSON. Built in the browser from what the
 * pages read; calculated and counted values, which follow from the others, are left out.
 */

export interface LifeExportData {
  /** The areas exported, in the writer's order. */
  readonly areas: readonly LifeArea[];
  /** The writer's metrics; those of other areas are left out. */
  readonly metrics: readonly LifeMetric[];
  readonly values: readonly LifeValue[];
  readonly logs: readonly LifeLog[];
  /** Each log's items, by log id. */
  readonly items: ReadonlyMap<number, readonly LifeLogItem[]>;
}

interface Formatting {
  readonly words: LifeWords;
  readonly format: (value: number) => string;
  readonly language: string;
  readonly t: TranslationFunction;
}

const byPosition = <T extends { readonly position: number; readonly id: number }>(list: readonly T[]) =>
  [...list].sort((left, right) => left.position - right.position || left.id - right.id);

/** The metrics of an area in their order, archived ones included (their history is the writer's too). */
const metricsOf = (data: LifeExportData, area: LifeArea) => byPosition(data.metrics.filter((metric) => metric.areaId === area.id));
const logsOf = (data: LifeExportData, area: LifeArea) => byPosition(data.logs.filter((log) => log.areaId === area.id));

/** The values typed by the writer, period by period (counted ones, read from the journal, are left out). */
function typedValues(data: LifeExportData, metric: LifeMetric): LifeValue[] {
  return data.values.filter((value) => value.metricId === metric.id && !value.counted).sort((left, right) => left.period.localeCompare(right.period));
}

/** The values rows: area, metric, period, value as the grids write it. */
export function lifeValuesRows(data: LifeExportData, { words, format, t }: Formatting): string[][] {
  const rows: string[][] = [[t('lifeExportArea'), t('lifeExportMetric'), t('lifeExportPeriod'), t('lifeExportValue')]];
  for (const area of data.areas) {
    for (const metric of metricsOf(data, area)) {
      for (const value of typedValues(data, metric)) rows.push([area.name, metric.name, value.period, lifeCellText(metric, value, words, format)]);
    }
  }
  return rows;
}

/** The values as a CSV the import reads as a value per row: area, metric, period, value. */
export function lifeValuesCsv(data: LifeExportData, formatting: Formatting): string {
  return toDelimited(lifeValuesRows(data, formatting), ',');
}

/** The log items rows: area, log, title, status, days, and each field's value as `Field: value`. */
export function lifeItemsRows(data: LifeExportData, { words, language, t }: Formatting): string[][] {
  const rows: string[][] = [[t('lifeExportArea'), t('lifeExportLog'), t('lifeExportItemTitle'), t('lifeExportStatus'), t('lifeExportDate'), t('lifeExportLastDay'), t('lifeExportFields')]];
  for (const area of data.areas) {
    for (const log of logsOf(data, area)) {
      for (const item of data.items.get(log.id) ?? []) {
        const fields = log.fields
          .map((field) => [field.name, fieldValueText(field, valueOf(item, field.id), words, language)] as const)
          .filter(([, text]) => text !== '')
          .map(([name, text]) => `${name}: ${text}`);
        rows.push([area.name, log.name, item.title, t(LIFE_LOG_STATUS_KEYS[item.status]), item.occurredOn ?? '', item.endedOn ?? '', fields.join('; ')]);
      }
    }
  }
  return rows;
}

/** The log items as a CSV: area, log, title, status, days, and each field's value as `Field: value`. */
export function lifeItemsCsv(data: LifeExportData, formatting: Formatting): string {
  return toDelimited(lifeItemsRows(data, formatting), ',');
}

/** An Excel workbook (`.xlsx`) with two sheets: Values (readable back by `/life/import`) and Log items. */
export function lifeExportXlsx(data: LifeExportData, formatting: Formatting): Uint8Array {
  return buildXlsxWorkbook([
    { name: formatting.t('lifeExportSheetValues'), rows: lifeValuesRows(data, formatting) },
    { name: formatting.t('lifeExportSheetItems'), rows: lifeItemsRows(data, formatting) },
  ]);
}

/** An item as the JSON export writes it: each value under its field's name. */
function itemJson(log: LifeLog, item: LifeLogItem) {
  const fieldName = (fieldId: number) => log.fields.find((field) => field.id === fieldId)?.name ?? null;
  return {
    title: item.title,
    status: item.status,
    occurredOn: item.occurredOn,
    endedOn: item.endedOn,
    values: item.values.map((value) => ({ field: fieldName(value.fieldId), value: value.value, text: value.text, date: value.date })),
  };
}

/** Everything of the areas as JSON: each area with its metrics and their values, and its logs with their fields and items. */
export function lifeExportJson(data: LifeExportData, exportedAt: string): string {
  const areas = data.areas.map((area) => ({
    name: area.name,
    icon: area.icon,
    description: area.description,
    archived: area.archived,
    metrics: metricsOf(data, area).map((metric) => ({
      name: metric.name,
      type: metric.type,
      frequency: metric.frequency,
      direction: metric.direction,
      unit: metric.unit,
      minValue: metric.minValue,
      maxValue: metric.maxValue,
      labels: metric.labels,
      helpText: metric.helpText,
      formula: metric.formula,
      archived: metric.archived,
      values: typedValues(data, metric).map(({ period, value, text, notApplicable, marker, coverage }) => ({
        period, value, text, notApplicable, marker: marker ?? null, ...(coverage !== undefined && { coverage }),
      })),
    })),
    logs: logsOf(data, area).map((log) => ({
      name: log.name,
      icon: log.icon,
      archived: log.archived,
      fields: log.fields.map(({ name, type, unit, labels }) => ({ name, type, unit, labels })),
      items: (data.items.get(log.id) ?? []).map((item) => itemJson(log, item)),
    })),
  }));
  return `${JSON.stringify({ format: 'thoughty-life-tracking', version: 1, exportedAt, areas }, null, 2)}\n`;
}

/** A file name for the export: the app, the area's name in plain letters or "life-tracking", the day and the extension. */
export function lifeExportFilename(area: LifeArea | null, today: string, extension: 'csv' | 'json' | 'xlsx', part: 'values' | 'items' | null): string {
  const name = area
    ? area.name.normalize('NFKD').replaceAll(/[̀-ͯ]/g, '').toLowerCase().replaceAll(/[^a-z0-9]+/g, ' ').trim().replaceAll(' ', '-') || 'area'
    : 'life-tracking';
  const suffix = part ? `-${part}` : '';
  return `thoughty-${name}${suffix}-${today}.${extension}`;
}
