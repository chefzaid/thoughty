import type { LifeArea, LifeOutlook, LifeOutlookDraft } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { LifeScoreBoard } from './lifeAreaScores';

/**
 * The year's outlook and intentions (ADR 0029 › The year's outlook and intentions): what the writer hoped for a year,
 * per area and for their life as a whole, beside the score the year got. Worked out in the browser from the outlooks
 * and the yearly score board; nothing is stored but what the writer wrote.
 */

/** The hopes offered, on the area scores' scale. */
export const OUTLOOK_HOPES: readonly number[] = Array.from({ length: 11 }, (_, index) => index);
export const OUTLOOK_INTENTION_MAX_LENGTH = 2000;
/** The years an outlook can be written for, as the API takes them. */
export const OUTLOOK_FIRST_YEAR = 1900;
export const OUTLOOK_LAST_YEAR = 2100;
/** How close a score must come to the hope to count as the hope met, either way. */
export const OUTLOOK_MET_WITHIN = 0.5;

/** One row of a year's outlook: the life as a whole (`areaId` null) or an area. */
export interface OutlookRow {
  readonly areaId: number | null;
  readonly area: LifeArea | null;
}

/** A row as edited: the hope as the select holds it ('' for none) and the intentions as typed. */
export interface OutlookFields {
  readonly hope: string;
  readonly intention: string;
}

/** The key of a row, for the edited fields. */
export const rowKey = (areaId: number | null): string => (areaId === null ? 'life' : String(areaId));

/** The year's outlook of an area, or of the life as a whole. */
export const outlookOf = (outlooks: readonly LifeOutlook[], year: number, areaId: number | null): LifeOutlook | undefined =>
  outlooks.find((outlook) => outlook.year === year && outlook.areaId === areaId);

/** The rows of a year: the life as a whole, then the areas tracked, and an archived area only when it holds an outlook that year. */
export function outlookRows(areas: readonly LifeArea[], outlooks: readonly LifeOutlook[], year: number): OutlookRow[] {
  const shown = areas.filter((area) => !area.archived || outlookOf(outlooks, year, area.id) !== undefined);
  return [{ areaId: null, area: null }, ...shown.map((area) => ({ areaId: area.id, area }))];
}

/** The fields a row starts with: what the year's outlook holds. */
export function savedFields(outlook: LifeOutlook | undefined): OutlookFields {
  return { hope: outlook?.hope === null || outlook?.hope === undefined ? '' : String(outlook.hope), intention: outlook?.intention ?? '' };
}

/** What to write for the rows whose fields changed: each with its area, hope and intentions, an empty row taking its outlook away. */
export function changedOutlooks(
  rows: readonly OutlookRow[],
  edited: Readonly<Record<string, OutlookFields>>,
  outlooks: readonly LifeOutlook[],
  year: number,
): LifeOutlookDraft[] {
  return rows.flatMap((row) => {
    const fields = edited[rowKey(row.areaId)];
    if (!fields) return [];
    const saved = savedFields(outlookOf(outlooks, year, row.areaId));
    const intention = fields.intention.trim();
    if (fields.hope === saved.hope && intention === saved.intention.trim()) return [];
    return [{ areaId: row.areaId, hope: fields.hope === '' ? null : Number(fields.hope), intention: intention === '' ? null : intention }];
  });
}

/** The score a year got, so far or at its end, for an area or the life as a whole; none without a score. */
export function yearScore(board: LifeScoreBoard, areaId: number | null, year: number): number | undefined {
  const scores = areaId === null ? board.life : board.areas.find((row) => row.area.id === areaId)?.scores;
  return scores?.get(String(year));
}

/** How a score compares with the hope: met within half a point either way, above or below by how much. */
export type OutlookVerdict = { readonly kind: 'met' } | { readonly kind: 'above' | 'below'; readonly difference: number };

/** Compared as shown, to one decimal, so a score shown half a point from the hope meets it. */
export function compareWithHope(hope: number, score: number): OutlookVerdict {
  const difference = Math.round((score - hope) * 10) / 10;
  if (Math.abs(difference) <= OUTLOOK_MET_WITHIN) return { kind: 'met' };
  return { kind: difference > 0 ? 'above' : 'below', difference: Math.abs(difference) };
}

/** Whether a year is gone, the writer's current one or still ahead, from the writer's day. */
export function yearTense(year: number, today: string): 'past' | 'current' | 'future' {
  const current = Number(today.slice(0, 4));
  if (year < current) return 'past';
  return year === current ? 'current' : 'future';
}

/** The year an address asks for, or the writer's own when it asks for none or for one out of range. */
export function outlookYear(asked: string | null, today: string): number {
  const year = Number(asked);
  return asked !== null && Number.isInteger(year) && year >= OUTLOOK_FIRST_YEAR && year <= OUTLOOK_LAST_YEAR ? year : Number(today.slice(0, 4));
}

/** The name a row goes by: the life as a whole, or the area with its icon, archived ones said so. */
export function outlookRowName(row: OutlookRow, t: TranslationFunction): string {
  if (!row.area) return t('lifeOutlookLife');
  const name = [row.area.icon, row.area.name].filter(Boolean).join(' ');
  return row.area.archived ? t('lifeOutlookArchived', { name }) : name;
}
