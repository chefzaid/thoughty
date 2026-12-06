import type { LifeEra, LifeEvent } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay } from './lifeDates';
import { impactLabelKey, impactMark, impactTone } from './lifeTimeline';

/**
 * What an area's charts show behind their lines (ADR 0029 › Life timeline, events and state spans): the area's state
 * spans as bands (In a relationship from May 2018) and its life events as marks at their day (`|` for a breakup), placed
 * by the days each period of the chart covers.
 */
export interface LifeChartContext {
  readonly bands: readonly { readonly key: string; readonly label: string; readonly start: string; readonly end: string | null }[];
  readonly marks: readonly { readonly key: string; readonly label: string; readonly date: string; readonly impact: number }[];
  /** The writer's day, where an ongoing span stops. */
  readonly today: string;
}

/** The area's state spans and life events, for its charts. */
export function areaChartContext(areaId: number, eras: readonly LifeEra[], events: readonly LifeEvent[], today: string, t: TranslationFunction): LifeChartContext {
  return {
    bands: eras.filter((era) => era.areaId === areaId && era.state).map((era) => ({ key: `era-${era.id}`, label: `${era.state} · ${era.name}`, start: era.startDate, end: era.endDate })),
    marks: events.filter((event) => event.areaId === areaId).map((event) => ({
      key: `event-${event.id}`, label: event.title?.trim() || t('lifeEventUntitled'), date: event.date, impact: event.impact,
    })),
    today,
  };
}

type Bounds = readonly { readonly first: string; readonly last: string }[];

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** Where a day falls across a chart of these periods, from 0 to 1, or null outside them. */
export function chartPlace(bounds: Bounds, day: string): number | null {
  const index = bounds.findIndex((period) => day >= period.first && day <= period.last);
  if (index < 0) return null;
  const period = bounds[index]!;
  const within = (dayNumber(day) - dayNumber(period.first)) / (dayNumber(period.last) - dayNumber(period.first) + 1);
  return (index + within) / bounds.length;
}

/** The bands and marks that fall on the chart, each placed (`left`, `width` from 0 to 1), with a sentence saying them. */
export function placeContext(bounds: Bounds, context: LifeChartContext, language: Language, t: TranslationFunction) {
  const first = bounds[0]?.first;
  const last = bounds.at(-1)?.last;
  if (!first || !last) return { bands: [], marks: [], text: '' };
  const day = (value: string) => formatLifeDay(value, language);
  const bands = context.bands.flatMap((band) => {
    const end = band.end ?? context.today;
    if (band.start > last || end < first) return [];
    const left = chartPlace(bounds, band.start < first ? first : band.start)!;
    const right = end > last ? 1 : chartPlace(bounds, end)! + 1 / (bounds.length * 31);
    const when = band.end === null ? t('lifeTimelineSince', { start: day(band.start) }) : t('lifeTimelineFromTo', { start: day(band.start), end: day(band.end) });
    return [{ key: band.key, label: band.label, left, width: Math.max(right - left, 0.002), text: `${band.label}, ${when}` }];
  });
  const marks = context.marks.flatMap((mark) => {
    const left = chartPlace(bounds, mark.date);
    return left === null ? [] : [{ key: mark.key, label: mark.label, left, mark: impactMark(mark.impact), tone: impactTone(mark.impact), text: `${mark.label}, ${day(mark.date)}, ${t(impactLabelKey(mark.impact))}` }];
  });
  const parts = [
    bands.length > 0 ? t('lifeChartStates', { list: bands.map((band) => band.text).join('; ') }) : null,
    marks.length > 0 ? t('lifeChartEvents', { list: marks.map((mark) => mark.text).join('; ') }) : null,
  ];
  return { bands, marks, text: parts.filter(Boolean).join(' ') };
}
