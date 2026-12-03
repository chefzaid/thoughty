import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeEra } from '@/database/entities';

/** The days an area or a metric is tracked between, typed or taken from a life era (ADR 0029 › Start and end dates). */
export interface LifeDates {
  startsOn: string | null;
  endsOn: string | null;
  eraId: number | null;
}

export type LifeDateChanges = Partial<LifeDates>;

const NO_DATES: LifeDates = { startsOn: null, endsOn: null, eraId: null };
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;

const yearOf = (day: string) => Number(day.slice(0, 4));

/** Refuses an end before the start, or a year outside 1900 to 2100 (`400 LIFE_DATES_INVALID`), as periods are. */
export function assertLifeDates({ startsOn, endsOn }: Pick<LifeDates, 'startsOn' | 'endsOn'>): void {
  const outside = [startsOn, endsOn].some((day) => day !== null && (yearOf(day) < FIRST_YEAR || yearOf(day) > LAST_YEAR));
  if (outside || (startsOn !== null && endsOn !== null && startsOn > endsOn)) {
    throw apiError(BadRequestException, 'LIFE_DATES_INVALID');
  }
}

/** The day before `day` (`YYYY-MM-DD`). */
export function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * The dates after `changes`, from `current` (none for a new area or metric):
 * - a life era (`eraId`) gives its first and last days, kept in step with it afterwards (`404 LIFE_ERA_NOT_FOUND` for
 *   another writer's);
 * - typed dates, or `eraId: null`, make them dates of its own, starting from the era's last ones;
 * - nothing given keeps them as they are.
 */
export async function resolveLifeDates(
  manager: EntityManager,
  userId: number,
  current: LifeDates | null,
  changes: LifeDateChanges,
): Promise<LifeDates> {
  const base = current ?? NO_DATES;
  if (changes.eraId !== undefined && changes.eraId !== null) {
    const era = await manager.getRepository(LifeEra).findOne({ where: { id: changes.eraId, userId } });
    if (!era) throw apiError(NotFoundException, 'LIFE_ERA_NOT_FOUND');
    return { startsOn: era.startDate, endsOn: era.endDate, eraId: era.id };
  }
  const typed = changes.startsOn !== undefined || changes.endsOn !== undefined;
  const dates = {
    startsOn: changes.startsOn !== undefined ? changes.startsOn : base.startsOn,
    endsOn: changes.endsOn !== undefined ? changes.endsOn : base.endsOn,
    eraId: typed || changes.eraId === null ? null : base.eraId,
  };
  assertLifeDates(dates);
  return dates;
}

/** The dates of a stored area or metric. */
export const datesOf = (item: LifeDates): LifeDates => ({ startsOn: item.startsOn ?? null, endsOn: item.endsOn ?? null, eraId: item.eraId ?? null });

/**
 * Moves the dates of the areas and metrics that follow a life era to its new first and last days. Run by the life era
 * service when an era's dates change, inside its write.
 */
export async function followLifeEra(manager: Pick<EntityManager, 'query'>, era: Pick<LifeEra, 'id' | 'startDate' | 'endDate'>): Promise<void> {
  for (const table of ['life_areas', 'life_metrics'] as const) {
    await manager.query(`UPDATE ${table} SET starts_on = $2, ends_on = $3, updated_at = CURRENT_TIMESTAMP WHERE era_id = $1`, [era.id, era.startDate, era.endDate]);
  }
}
