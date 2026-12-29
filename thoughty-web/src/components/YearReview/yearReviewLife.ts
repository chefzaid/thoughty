import type { LifeArea, LifeLog, LifeLogItem } from '../../services/api';
import type { LifeScoreBoard } from '../Life/lifeAreaScores';

/**
 * Life tracking in the year in review (ADR 0029 › Area scores and dashboards): the year's life score and each area's,
 * its best and hardest months, and what was done in each log. Pure functions over the boards and items the Life
 * tracking pages already read.
 */

/** Titles shown for each log, the earliest of the year first. */
export const TITLES_PER_LOG = 3;

export interface YearLifeSummary {
  readonly life: number | null;
  /** The areas with a score that year, highest first. */
  readonly areas: readonly { readonly area: LifeArea; readonly score: number }[];
  /** The months of the year with the highest and the lowest life score, when two months or more have one and differ. */
  readonly best: { readonly month: string; readonly score: number } | null;
  readonly worst: { readonly month: string; readonly score: number } | null;
  /** Each log with items done that year (by the day they happened), most first. */
  readonly logs: readonly { readonly log: LifeLog; readonly count: number; readonly titles: readonly string[] }[];
}

/** The month with the highest score and the one with the lowest (the earlier of equals), when they differ. */
function extremesOf(months: readonly (readonly [string, number])[]) {
  const [first] = months;
  if (!first) return null;
  let best = first;
  let worst = first;
  for (const month of months) {
    if (month[1] > best[1]) best = month;
    if (month[1] < worst[1]) worst = month;
  }
  return best[1] > worst[1] ? { best: { month: best[0], score: best[1] }, worst: { month: worst[0], score: worst[1] } } : null;
}

/** The year's life tracking from the scores by year and by month and every log's items. */
export function yearLifeSummary(year: number, byYear: LifeScoreBoard, byMonth: LifeScoreBoard, items: readonly { item: LifeLogItem; log: LifeLog }[]): YearLifeSummary {
  const key = String(year);
  const areas = byYear.areas
    .flatMap(({ area, scores }) => {
      if (area.sensitive) return [];
      const score = scores.get(key);
      return score === undefined ? [] : [{ area, score }];
    })
    .sort((left, right) => right.score - left.score);
  const months = [...byMonth.life].filter(([month]) => month.startsWith(`${key}-`)).sort(([left], [right]) => left.localeCompare(right));
  const extremes = extremesOf(months);

  const done = items
    .filter(({ item }) => item.status === 'done' && item.occurredOn?.startsWith(`${key}-`))
    .sort((left, right) => (left.item.occurredOn ?? '').localeCompare(right.item.occurredOn ?? ''));
  const byLog = new Map<number, { log: LifeLog; titles: string[] }>();
  for (const { item, log } of done) {
    const entry = byLog.get(log.id) ?? { log, titles: [] };
    entry.titles.push(item.title);
    byLog.set(log.id, entry);
  }
  const logs = [...byLog.values()]
    .map(({ log, titles }) => ({ log, count: titles.length, titles: titles.slice(0, TITLES_PER_LOG) }))
    .sort((left, right) => right.count - left.count || left.log.name.localeCompare(right.log.name));

  return {
    life: byYear.life.get(key) ?? null,
    areas,
    best: extremes?.best ?? null,
    worst: extremes?.worst ?? null,
    logs,
  };
}
