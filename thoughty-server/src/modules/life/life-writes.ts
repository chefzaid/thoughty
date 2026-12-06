import { BadRequestException, ConflictException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { apiError, type ApiErrorCode } from '@/common/errors';

const UNIQUE_VIOLATION = '23505';

/** Runs a write and turns a clash with another name (in any case) into the coded conflict of that list. */
export async function withNameCheck<T>(code: ApiErrorCode, write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error: unknown) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      throw apiError(ConflictException, code);
    }
    throw error;
  }
}

/**
 * Serializes one owner's additions to a list (`namespace`, e.g. a writer's areas or an area's metrics) for the rest of
 * the transaction, so its limit holds under concurrent requests.
 */
export async function lockList(manager: EntityManager, namespace: string, ownerId: number): Promise<void> {
  await manager.query('SELECT pg_advisory_xact_lock(hashtext($1), $2)', [namespace, ownerId]);
}

/** The position after the last of a list: `table` and `column` are this module's own constants, never input. */
export async function nextPosition(manager: EntityManager, table: string, column: string, ownerId: number): Promise<number> {
  const [{ next }] = (await manager.query(
    `SELECT COALESCE(MAX(position) + 1, 0)::int AS next FROM ${table} WHERE ${column} = $1`,
    [ownerId],
  )) as { next: number }[];
  return next;
}

/**
 * Puts every item of a list in the order of `ids`, which must hold each of `existing` once (`400 LIFE_ORDER_INVALID`),
 * so two pages open on an older list cannot leave two items at one place.
 */
export async function applyOrder(
  manager: EntityManager,
  table: 'life_areas' | 'life_metrics' | 'life_dashboards' | 'life_dashboard_widgets',
  existing: readonly number[],
  ids: readonly number[],
): Promise<void> {
  const known = new Set(existing);
  if (ids.length !== existing.length || new Set(ids).size !== ids.length || ids.some((id) => !known.has(id))) {
    throw apiError(BadRequestException, 'LIFE_ORDER_INVALID');
  }
  await manager.query(
    `UPDATE ${table} AS item SET position = ordered.position - 1
       FROM unnest($1::int[]) WITH ORDINALITY AS ordered(id, position)
      WHERE item.id = ordered.id`,
    [ids],
  );
}
