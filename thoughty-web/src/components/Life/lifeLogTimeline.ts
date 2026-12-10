import type { LifeLogItem } from '../../services/api';

/**
 * A log's timeline (ADR 0029 › Logs): each year its items covered, the latest first, each item a bar from its first day
 * to its last (cut at the year's ends, so a trip across New Year shows in both), placed on lanes so bars never overlap.
 * Pure functions over the items and days (`YYYY-MM-DD`).
 */

export interface TimelineBar {
  readonly item: LifeLogItem;
  /** Where the bar starts and how wide it is, in percent of the year. */
  readonly left: number;
  readonly width: number;
  /** The lane, from 0, the bar sits on. */
  readonly lane: number;
  /** Whether the item began a year before, or goes on into the next. */
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

export interface TimelineYear {
  readonly year: number;
  readonly bars: readonly TimelineBar[];
  readonly lanes: number;
}

const DAY_MS = 86_400_000;
/** The narrowest bar, so a one-day item stays visible and pressable. */
const MIN_WIDTH = 0.8;
const dayIndex = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** The years the items cover, the latest first, each with its bars on lanes. Items without a day are left out. */
export function logTimeline(items: readonly LifeLogItem[]): TimelineYear[] {
  const dated = items.flatMap((item) => (item.occurredOn ? [{ item, first: item.occurredOn, last: item.endedOn ?? item.occurredOn }] : []));
  const years = new Set<number>();
  for (const { first, last } of dated) {
    for (let year = Number(first.slice(0, 4)); year <= Number(last.slice(0, 4)); year += 1) years.add(year);
  }
  return [...years].sort((left, right) => right - left).map((year) => {
    const start = dayIndex(`${year}-01-01`);
    const length = dayIndex(`${year + 1}-01-01`) - start;
    const spans = dated
      .filter(({ first, last }) => Number(first.slice(0, 4)) <= year && year <= Number(last.slice(0, 4)))
      .map(({ item, first, last }) => {
        const from = Math.max(dayIndex(first), start);
        const to = Math.min(dayIndex(last), start + length - 1);
        return { item, from, to, continuesBefore: dayIndex(first) < start, continuesAfter: dayIndex(last) >= start + length };
      })
      .sort((left, right) => left.from - right.from || right.to - left.to || left.item.id - right.item.id);
    const laneEnds: number[] = [];
    const bars = spans.map(({ item, from, to, continuesBefore, continuesAfter }): TimelineBar => {
      let lane = laneEnds.findIndex((end) => end < from);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = to;
      const left = ((from - start) / length) * 100;
      return { item, left, width: Math.min(Math.max(((to - from + 1) / length) * 100, MIN_WIDTH), 100 - left), lane, continuesBefore, continuesAfter };
    });
    return { year, bars, lanes: laneEnds.length };
  });
}
