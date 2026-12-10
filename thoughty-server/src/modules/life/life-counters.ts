import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hideLockedEntriesSql } from '@/common/content-lock';
import { apiError } from '@/common/errors';
import { LifeMetric, type LifeMetricFrequency, type LifeMetricType } from '@/database/entities';
import { ISO_DAY_OF, WritersCalendarService, weekStartSql } from '@/modules/writers-calendar';
import type { CreateLifeMetricDto, UpdateLifeMetricDto } from './dto';

/** What a counter counts the entries of: tags, people and groups of people. */
export type LifeCounterSources = Pick<LifeMetric, 'counterTags' | 'counterPersonIds' | 'counterGroups'>;

/** The sources of a metric that is not a counter: none. */
export const NO_COUNTER_SOURCES: LifeCounterSources = { counterTags: [], counterPersonIds: [], counterGroups: [] };

/** Anything that runs SQL: a repository or an entity manager. */
interface SqlRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The first day of the period of frequency `frequency` (SQL) holding the day `day` (SQL): a week from the writer's week
 * start (the ISO day number in `isoStart`), any other period as `date_trunc` cuts it. Both are this module's own SQL.
 */
export const periodOfDaySql = (frequency: string, day: string, isoStart: string) =>
  `(CASE WHEN ${frequency} = 'week' THEN ${weekStartSql(day, isoStart)} ELSE date_trunc(${frequency}, ${day}::timestamp)::date END)`;

const entryPeriodSql = (frequency: string, isoStart: string) => periodOfDaySql(frequency, 'e.date', isoStart);

/**
 * The entries a counter counts: the writer's own, out of the recycle bin, no sealed time capsule and, unless the request
 * is unlocked, no locked entry (as Stats counts them). `$1` is the writer; the caller joins it as `e`.
 */
const countedEntriesSql = (userId: number) => `e.user_id = $1 AND e.deleted_at IS NULL AND e.sealed_until IS NULL${hideLockedEntriesSql(userId)}`;

/** Whether an entry `e` is one a counter `m` counts: it carries one of its tags, or mentions one of its people or groups. */
const MATCHES_SQL = `(e.tags && m.counter_tags
  OR EXISTS (
    SELECT 1 FROM entry_people ep JOIN people p ON p.id = ep.person_id
     WHERE ep.entry_id = e.id
       AND (p.id = ANY(m.counter_person_ids)
            OR EXISTS (SELECT 1 FROM unnest(p.groups) AS g(name), unnest(m.counter_groups) AS c(name) WHERE lower(g.name) = lower(c.name)))))`;

/**
 * The sources a metric gets once `changes` apply to it (`current` for an existing one), checked: a counter counts the
 * entries of at least one tag, person or group (`400 LIFE_COUNTER_SOURCE_REQUIRED`), its people are the writer's own
 * (`404 PERSON_NOT_FOUND`); another type takes none (`400 LIFE_METRIC_SCALE_INVALID`), and a metric that stops being a
 * counter lets its sources go. A counter changed without new sources keeps its own.
 */
export async function resolveCounterSources(
  runner: SqlRunner,
  userId: number,
  type: LifeMetricType,
  current: LifeCounterSources | null,
  changes: CreateLifeMetricDto | UpdateLifeMetricDto,
): Promise<LifeCounterSources> {
  const given = [changes.counterTags, changes.counterPersonIds, changes.counterGroups];
  if (type !== 'counter') {
    if (given.some((list) => (list?.length ?? 0) > 0)) {
      throw apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', 'Only a counter counts tags, people or groups');
    }
    return NO_COUNTER_SOURCES;
  }
  const kept = current ?? NO_COUNTER_SOURCES;
  // A counter whose sources are not changed keeps them as they are (a person deleted since may have left none)
  if (current && given.every((list) => list === undefined)) return kept;
  const sources: LifeCounterSources = {
    counterTags: changes.counterTags ?? kept.counterTags,
    counterPersonIds: [...new Set(changes.counterPersonIds ?? kept.counterPersonIds)],
    counterGroups: changes.counterGroups ?? kept.counterGroups,
  };
  if (sources.counterTags.length + sources.counterPersonIds.length + sources.counterGroups.length === 0) {
    throw apiError(BadRequestException, 'LIFE_COUNTER_SOURCE_REQUIRED');
  }
  if (sources.counterPersonIds.length > 0) {
    const [{ found }] = (await runner.query(
      'SELECT COUNT(*)::int AS found FROM people WHERE user_id = $1 AND id = ANY($2::int[])',
      [userId, sources.counterPersonIds],
    )) as { found: number }[];
    if (found !== sources.counterPersonIds.length) throw apiError(NotFoundException, 'PERSON_NOT_FOUND');
  }
  return sources;
}

/**
 * Counter metrics (ADR 0029 › Counters): a counter's value for a period is how many of the writer's entries of that
 * period carry one of its tags or mention one of its people or groups. Only a period in which the writer wrote some
 * entry is counted (zero when none matches); a period without any entry takes a count typed by hand, kept as any value.
 */
@Injectable()
export class LifeCountersService {
  constructor(
    @InjectRepository(LifeMetric)
    private readonly metricRepository: Repository<LifeMetric>,
    private readonly calendar: WritersCalendarService,
  ) {}

  /**
   * The counted periods of the writer's counters (`metricIds`, already checked as theirs), by metric: each period's
   * first day (`YYYY-MM-DD`) and how many entries match, for every period in which the writer wrote an entry.
   */
  async counts(userId: number, metricIds: readonly number[]): Promise<Map<number, Map<string, number>>> {
    const counts = new Map<number, Map<string, number>>();
    if (metricIds.length === 0) return counts;
    const { weekStart } = await this.calendar.effective(userId);
    const rows = (await this.metricRepository.query(
      `SELECT m.id AS "metricId", to_char(${entryPeriodSql('m.frequency', '$3')}, 'YYYY-MM-DD') AS "periodStart",
              (COUNT(*) FILTER (WHERE ${MATCHES_SQL}))::int AS count
         FROM life_metrics m
         JOIN entries e ON ${countedEntriesSql(userId)}
        WHERE m.id = ANY($2::int[]) AND m.type = 'counter'
        GROUP BY m.id, 2`,
      [userId, metricIds, ISO_DAY_OF[weekStart]],
    )) as { metricId: number; periodStart: string; count: number }[];
    for (const row of rows) {
      const own = counts.get(row.metricId) ?? new Map<string, number>();
      own.set(row.periodStart, row.count);
      counts.set(row.metricId, own);
    }
    return counts;
  }

  /**
   * The worked-out periods of the writer's mood metrics (`metricIds`, already checked as theirs), by metric: each
   * period's first day and the average, to two decimals, of the moods of its entries, for every period with one.
   */
  async moods(userId: number, metricIds: readonly number[]): Promise<Map<number, Map<string, number>>> {
    const moods = new Map<number, Map<string, number>>();
    if (metricIds.length === 0) return moods;
    const { weekStart } = await this.calendar.effective(userId);
    const rows = (await this.metricRepository.query(
      `SELECT m.id AS "metricId", to_char(${entryPeriodSql('m.frequency', '$3')}, 'YYYY-MM-DD') AS "periodStart",
              round(avg(e.mood), 2)::float AS average
         FROM life_metrics m
         JOIN entries e ON ${countedEntriesSql(userId)} AND e.mood IS NOT NULL
        WHERE m.id = ANY($2::int[]) AND m.type = 'mood'
        GROUP BY m.id, 2`,
      [userId, metricIds, ISO_DAY_OF[weekStart]],
    )) as { metricId: number; periodStart: string; average: number }[];
    for (const row of rows) {
      const own = moods.get(row.metricId) ?? new Map<string, number>();
      own.set(row.periodStart, Number(row.average));
      moods.set(row.metricId, own);
    }
    return moods;
  }

  /** Whether an entry of the period of `frequency` starting on `periodStart` has a mood, so a mood metric works it out. */
  async hasMood(userId: number, frequency: LifeMetricFrequency, periodStart: string): Promise<boolean> {
    const { weekStart } = await this.calendar.effective(userId);
    const [{ recorded }] = (await this.metricRepository.query(
      `SELECT EXISTS (
         SELECT 1 FROM entries e
          WHERE ${countedEntriesSql(userId)} AND e.mood IS NOT NULL AND ${entryPeriodSql('$2::text', '$4')} = $3::date
       ) AS recorded`,
      [userId, frequency, periodStart, ISO_DAY_OF[weekStart]],
    )) as { recorded: boolean }[];
    return recorded;
  }

  /** Whether the writer wrote an entry in the period of `frequency` starting on `periodStart`, so a counter counts it. */
  async isCounted(userId: number, frequency: LifeMetricFrequency, periodStart: string): Promise<boolean> {
    const { weekStart } = await this.calendar.effective(userId);
    const [{ counted }] = (await this.metricRepository.query(
      `SELECT EXISTS (
         SELECT 1 FROM entries e
          WHERE ${countedEntriesSql(userId)} AND ${entryPeriodSql('$2::text', '$4')} = $3::date
       ) AS counted`,
      [userId, frequency, periodStart, ISO_DAY_OF[weekStart]],
    )) as { counted: boolean }[];
    return counted;
  }
}
