import type { LifeEvent, LifeEventImpact } from '../../services/api';
import { weekStartOf } from '../../utils/writersCalendar';
import { daysInMonth } from './lifePeriods';

/**
 * The life timeline's model (ADR 0029 › Life timeline, events and state spans): a window of days at one of four zooms,
 * from the whole life down to a month of days, where each era, event, log item and score is placed. Pure functions;
 * the page draws what they answer and lists the same things in a table for readers who do not see the drawing.
 */

/** How a life event weighed, from very hard to very good. */
export const LIFE_EVENT_IMPACTS: readonly LifeEventImpact[] = [-2, -1, 0, 1, 2];
/** The translation key of an impact's word (Very hard … Very good). */
export const impactLabelKey = (impact: LifeEventImpact | number): string => `lifeEventImpact_${impact < 0 ? `minus${-impact}` : impact}`;
/** An impact's mark, so it reads without its colour: ▼ hard, ● neither, ▲ good, doubled when very. */
export const impactMark = (impact: number): string => {
  if (impact === 0) return '●';
  const mark = impact > 0 ? '▲' : '▼';
  return Math.abs(impact) > 1 ? `${mark}${mark}` : mark;
};

/** How an impact is coloured: good, hard or neither, with its mark beside it. */
export const impactTone = (impact: number): 'good' | 'hard' | 'neither' => {
  if (impact > 0) return 'good';
  return impact < 0 ? 'hard' : 'neither';
};

export type TimelineZoom = 'life' | 'decade' | 'year' | 'month';
export const TIMELINE_ZOOMS: readonly TimelineZoom[] = ['life', 'decade', 'year', 'month'];

/** The days the timeline shows, both included. */
export interface TimelineWindow {
  readonly zoom: TimelineZoom;
  readonly start: string;
  readonly end: string;
}

const DAY_MS = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const yearOf = (day: string) => Number(day.slice(0, 4));
const monthOf = (day: string) => Number(day.slice(5, 7));
const lastOfMonth = (year: number, month: number) => `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`;

/** The whole life: from the decade of the first thing dated (or this one) to the end of the writer's current year. */
export function lifeWindow(first: string | null, today: string): TimelineWindow {
  const from = Math.floor(yearOf(first && first < today ? first : today) / 10) * 10;
  return { zoom: 'life', start: `${from}-01-01`, end: `${yearOf(today)}-12-31` };
}

/** The view of a zoom holding `day`: its decade, its year or its month (the whole life is `lifeWindow`'s). */
export function windowAt(zoom: Exclude<TimelineZoom, 'life'>, day: string): TimelineWindow {
  const year = yearOf(day);
  if (zoom === 'decade') {
    const from = Math.floor(year / 10) * 10;
    return { zoom, start: `${from}-01-01`, end: `${from + 9}-12-31` };
  }
  if (zoom === 'year') return { zoom, start: `${year}-01-01`, end: `${year}-12-31` };
  return { zoom, start: `${year}-${pad(monthOf(day))}-01`, end: lastOfMonth(year, monthOf(day)) };
}

/** The view one step closer around `day` (the whole life holds decades, a decade years, a year months); a month stays. */
export function zoomedIn(view: TimelineWindow, day: string): TimelineWindow {
  const next = TIMELINE_ZOOMS[Math.min(TIMELINE_ZOOMS.indexOf(view.zoom) + 1, TIMELINE_ZOOMS.length - 1)]!;
  return next === 'life' ? view : windowAt(next, day < view.start || day > view.end ? view.start : day);
}

/** The view one step further out, holding this one; the whole life stays. */
export function zoomedOut(view: TimelineWindow, life: TimelineWindow): TimelineWindow {
  if (view.zoom === 'decade' || view.zoom === 'life') return life;
  return windowAt(view.zoom === 'year' ? 'decade' : 'year', view.start);
}

/** The view before (`by` -1) or after (1) at the same zoom; the whole life does not move. */
export function shifted(view: TimelineWindow, by: -1 | 1): TimelineWindow {
  const year = yearOf(view.start);
  switch (view.zoom) {
    case 'decade':
      return windowAt('decade', `${year + 10 * by}-01-01`);
    case 'year':
      return windowAt('year', `${year + by}-01-01`);
    case 'month': {
      const index = year * 12 + monthOf(view.start) - 1 + by;
      return windowAt('month', `${Math.floor(index / 12)}-${pad((index % 12) + 1)}-01`);
    }
    default:
      return view;
  }
}

/** Where a day starts across the view, from 0 to 1. */
export function placeOf(view: TimelineWindow, day: string): number {
  const from = dayNumber(view.start);
  return (dayNumber(day) - from) / (dayNumber(view.end) - from + 1);
}

/** Whether anything from `start` to `end` (a single day when none) shows in the view. */
export const overlaps = (view: TimelineWindow, start: string, end: string | null = start): boolean => start <= view.end && (end ?? start) >= view.start;

/** A span's box across the view (`left` and `width` from 0 to 1), cut at its edges; an ongoing span ends on `today`. */
export function boxOf(view: TimelineWindow, start: string, end: string | null, today: string): { left: number; width: number } | null {
  const last = end ?? (today > start ? today : start);
  if (!overlaps(view, start, last)) return null;
  const left = placeOf(view, start < view.start ? view.start : start);
  const right = placeOf(view, last > view.end ? view.end : last) + 1 / (dayNumber(view.end) - dayNumber(view.start) + 1);
  return { left, width: right - left };
}

/** Rows for spans that overlap, each span in the first row where the one before has ended: index by span, in order. */
export function lanesOf<T extends { readonly start: string; readonly end: string | null }>(spans: readonly T[], today: string): Map<T, number> {
  const lanes: string[] = [];
  const placed = new Map<T, number>();
  for (const span of [...spans].sort((left, right) => left.start.localeCompare(right.start))) {
    const last = span.end ?? today;
    let lane = lanes.findIndex((end) => end < span.start);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = last;
    placed.set(span, lane);
  }
  return placed;
}

/**
 * The marks under the timeline: each decade or year of the whole life, the years of a decade, a year's months, a month's
 * days, the first day of each of the writer's weeks marked (`weekStart`).
 */
export function ticksOf(view: TimelineWindow, language: string): { readonly day: string; readonly label: string; readonly weekStart?: boolean }[] {
  const first = yearOf(view.start);
  const last = yearOf(view.end);
  switch (view.zoom) {
    case 'life': {
      const step = last - first >= 40 ? 10 : 5;
      return Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, index) => ({ day: `${first + index * step}-01-01`, label: String(first + index * step) }));
    }
    case 'decade':
      return Array.from({ length: 10 }, (_, index) => ({ day: `${first + index}-01-01`, label: String(first + index) }));
    case 'year': {
      const month = new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' });
      return Array.from({ length: 12 }, (_, index) => ({ day: `${first}-${pad(index + 1)}-01`, label: month.format(new Date(Date.UTC(first, index, 1))) }));
    }
    default: {
      const days = daysInMonth(first, monthOf(view.start));
      return Array.from({ length: days }, (_, index) => {
        const day = `${view.start.slice(0, 8)}${pad(index + 1)}`;
        return { day, label: String(index + 1), weekStart: weekStartOf(day) === day };
      });
    }
  }
}

/** The view named for the reader: the whole life's years, a decade, a year, a month. */
export function windowText(view: TimelineWindow, language: string): string {
  if (view.zoom === 'month') return new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${view.start}T00:00:00Z`));
  if (view.zoom === 'year') return view.start.slice(0, 4);
  return `${view.start.slice(0, 4)}–${view.end.slice(0, 4)}`;
}

/** The year's achievements (events that weighed well) and misfortunes (that weighed hard), the earliest first, in one area or all. */
export function yearEvents(events: readonly LifeEvent[], year: number, areaId: number | null = null): { achievements: LifeEvent[]; misfortunes: LifeEvent[] } {
  const own = events.filter((event) => yearOf(event.date) === year && (areaId === null || event.areaId === areaId));
  return { achievements: own.filter((event) => event.impact > 0), misfortunes: own.filter((event) => event.impact < 0) };
}

/** The years that hold a life event, the latest first. */
export const eventYears = (events: readonly LifeEvent[]): number[] => [...new Set(events.map((event) => yearOf(event.date)))].sort((left, right) => right - left);
