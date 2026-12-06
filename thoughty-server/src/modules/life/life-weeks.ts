import type { EntityManager } from 'typeorm';
import { ISO_DAY_OF, type WeekStart, weekStartSql } from '@/modules/writers-calendar/writers-calendar';

/**
 * Moves the writer's weekly values and the notes on them to weeks starting on `weekStart` (ADR 0030): each to the week
 * holding its fourth day, the week it shares most days with. Every stored week starts on the writer's week start, so
 * the move is the same few days for all of them and never lands two weeks of a metric on one (it is undone by moving
 * them back). Runs in the transaction that changes the writer's week start.
 */
export async function moveLifeWeeks(manager: EntityManager, userId: number, weekStart: WeekStart): Promise<void> {
  const parameters = [userId, ISO_DAY_OF[weekStart]];
  const weekly = `SELECT m.id FROM life_metrics m JOIN life_areas a ON a.id = m.area_id WHERE a.user_id = $1 AND m.frequency = 'week'`;
  await manager.query(
    `UPDATE life_metric_values v SET period_start = ${weekStartSql('v.period_start + 3', '$2')}
      WHERE v.metric_id IN (${weekly}) AND v.period_start <> ${weekStartSql('v.period_start + 3', '$2')}`,
    parameters,
  );
  await manager.query(
    `UPDATE life_entry_links l SET period_start = ${weekStartSql('l.period_start + 3', '$2')}
      WHERE l.metric_id IN (${weekly}) AND l.period_start <> ${weekStartSql('l.period_start + 3', '$2')}`,
    parameters,
  );
}
