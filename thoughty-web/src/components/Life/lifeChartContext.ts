import type { LifeEra, LifeEvent, LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { formatLifeDay, periodBounds } from './lifeDates';
import { impactLabelKey, impactMark, impactTone } from './lifeTimeline';

/**
 * What an area's charts show behind their lines (ADR 0029 › Life timeline, events and state spans): the area's state
 * spans and the eras of no area as bands (In a relationship from May 2018, University) and its life events as marks at their day (`▼` for a breakup), and on
 * a metric's chart the markers typed beside its values (`|`, ADR 0029 › Markers typed in a cell), placed by the days each
 * period of the chart covers.
 */
export interface LifeChartContext {
  readonly bands: readonly { readonly key: string; readonly label: string; readonly start: string; readonly end: string | null }[];
  /** Life events, with their impact, and markers typed in a cell (`impact` null), at their day. */
  readonly marks: readonly { readonly key: string; readonly label: string; readonly date: string; readonly impact: number | null }[];
  /** The writer's day, where an ongoing span stops. */
  readonly today: string;
}

/** An era's band: its state and name for an area's state span, its name for an era of no area, with any quality rating. */
const eraLabel = (era: LifeEra, t: TranslationFunction) => [
  era.state ? `${era.state} · ${era.name}` : era.name,
  era.rating != null ? t('lifeEraRatingOutOf', { rating: era.rating }) : null,
].filter(Boolean).join(' · ');

/** The area's state spans, the eras of no area (school years, a stay abroad) and the area's life events, for its charts. */
export function areaChartContext(areaId: number, eras: readonly LifeEra[], events: readonly LifeEvent[], today: string, t: TranslationFunction): LifeChartContext {
  return {
    bands: eras
      .filter((era) => (era.areaId === areaId && era.state) || era.areaId === null)
      .map((era) => ({ key: `era-${era.id}`, label: eraLabel(era, t), start: era.startDate, end: era.endDate })),
    marks: events.filter((event) => event.areaId === areaId).map((event) => ({
      key: `event-${event.id}`, label: event.title?.trim() || t('lifeEventUntitled'), date: event.date, impact: event.impact,
    })),
    today,
  };
}

/** The middle day of a period, where its marker is drawn. */
function middleDay(frequency: LifeMetric['frequency'], period: string): string {
  const { first, last } = periodBounds(frequency, period);
  const days = Math.floor((dayNumber(first) + dayNumber(last)) / 2);
  return new Date(days * DAY_MS).toISOString().slice(0, 10);
}

/** The context with the markers typed beside a metric's values added, each at its period's middle day. */
export function withMarkers(context: LifeChartContext, metric: LifeMetric, values: Iterable<LifeValue>, t: TranslationFunction): LifeChartContext {
  const marks = [...values].flatMap((value) => (value.metricId !== metric.id || value.marker === undefined ? [] : [{
    key: `marker-${metric.id}-${value.period}`, label: value.marker || t('lifeMarkerUnnamed'), date: middleDay(metric.frequency, value.period), impact: null,
  }]));
  return marks.length === 0 ? context : { ...context, marks: [...context.marks, ...marks] };
}

/** A life event's mark or a marker, placed on a chart, with what it says. */
interface PlacedMark {
  readonly key: string;
  readonly label: string;
  readonly left: number;
  readonly mark: string;
  readonly tone: 'good' | 'hard' | 'neither' | 'marker';
  readonly text: string;
  /** A life event, rather than a marker typed in a cell. */
  readonly event: boolean;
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
  const marks = context.marks.flatMap(({ key, label, date, impact }): PlacedMark[] => {
    const left = chartPlace(bounds, date);
    if (left === null) return [];
    if (impact === null) return [{ key, label, left, mark: '|', tone: 'marker', text: `${label}, ${day(date)}`, event: false }];
    return [{ key, label, left, mark: impactMark(impact), tone: impactTone(impact), text: `${label}, ${day(date)}, ${t(impactLabelKey(impact))}`, event: true }];
  });
  const events = marks.filter((mark) => mark.event);
  const markers = marks.filter((mark) => !mark.event);
  const parts = [
    bands.length > 0 ? t('lifeChartStates', { list: bands.map((band) => band.text).join('; ') }) : null,
    events.length > 0 ? t('lifeChartEvents', { list: events.map((mark) => mark.text).join('; ') }) : null,
    markers.length > 0 ? t('lifeChartMarkers', { list: markers.map((mark) => mark.text).join('; ') }) : null,
  ];
  return { bands, marks, text: parts.filter(Boolean).join(' ') };
}
