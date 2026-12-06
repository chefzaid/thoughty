import { BadRequestException, ConflictException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetricFrequency, LifeMetricType } from '@/database/entities';
import {
  checkLifeFormula,
  closesLifeFormulaLoop,
  LifeFormulaError,
  lifeFormulaInputs,
  parseLifeFormula,
  type LifeFormulaInput,
} from './life-formula';

/** Anything that runs SQL: a repository or an entity manager. */
interface SqlRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/** A metric's formula as kept, and the metrics it reads; none for a metric of another type. */
export interface ResolvedLifeFormula {
  formula: string | null;
  inputIds: number[];
}

const NO_FORMULA: ResolvedLifeFormula = { formula: null, inputIds: [] };

/**
 * The formula a metric of `type` tracked `frequency` gets once `given` (undefined to keep `current`) applies, checked
 * against its area (ADR 0031): only a formula has one, and it needs one; it reads the area's other metrics that hold
 * numbers, one tracked more often only inside an aggregate, and no loop back to itself through other formulas (`400
 * LIFE_FORMULA_INVALID`, `400 LIFE_FORMULA_LOOP`). Run under the area's metrics lock, so two saves cannot close a loop.
 */
export async function resolveLifeFormula(
  runner: SqlRunner,
  target: { areaId: number; metricId: number | null; type: LifeMetricType; frequency: LifeMetricFrequency },
  given: string | null | undefined,
  current: string | null,
): Promise<ResolvedLifeFormula> {
  if (target.type !== 'formula') {
    if (given !== undefined && given !== null) throw apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', 'Only a formula metric has a formula');
    return NO_FORMULA;
  }
  const text = (given === undefined ? current : given)?.trim() ?? '';
  const others = (await runner.query(
    'SELECT id, type, frequency FROM life_metrics WHERE area_id = $1 AND id <> $2',
    [target.areaId, target.metricId ?? 0],
  )) as ({ id: number } & LifeFormulaInput)[];
  let inputIds: number[];
  try {
    const formula = parseLifeFormula(text);
    checkLifeFormula(formula, target.frequency, new Map(others.map((metric) => [metric.id, metric])));
    inputIds = lifeFormulaInputs(formula);
  } catch (error: unknown) {
    if (error instanceof LifeFormulaError) throw apiError(BadRequestException, 'LIFE_FORMULA_INVALID', error.message);
    throw error;
  }
  if (target.metricId !== null && closesLifeFormulaLoop(target.metricId, inputIds, await formulaReads(runner, target.areaId))) {
    throw apiError(BadRequestException, 'LIFE_FORMULA_LOOP');
  }
  return { formula: text, inputIds };
}

/** What each formula of the area reads, by formula metric. */
async function formulaReads(runner: SqlRunner, areaId: number): Promise<Map<number, number[]>> {
  const rows = (await runner.query(
    `SELECT i.metric_id AS "metricId", array_agg(i.input_metric_id ORDER BY i.input_metric_id) AS "inputIds"
       FROM life_metric_inputs i JOIN life_metrics m ON m.id = i.metric_id
      WHERE m.area_id = $1 GROUP BY i.metric_id`,
    [areaId],
  )) as { metricId: number; inputIds: number[] }[];
  return new Map(rows.map((row) => [row.metricId, row.inputIds]));
}

/** Keeps the metrics a formula metric reads (none for another type), in place of those it read before. */
export async function saveLifeFormulaInputs(runner: SqlRunner, metricId: number, inputIds: readonly number[]): Promise<void> {
  await runner.query('DELETE FROM life_metric_inputs WHERE metric_id = $1', [metricId]);
  if (inputIds.length === 0) return;
  await runner.query(
    'INSERT INTO life_metric_inputs (metric_id, input_metric_id) SELECT $1, unnest($2::int[])',
    [metricId, inputIds],
  );
}

/**
 * Refuses to delete a metric a formula reads, or to change its type or frequency, which would break the formula (`409
 * LIFE_METRIC_USED_IN_FORMULA`, naming the formulas).
 */
export async function assertNotReadByFormula(runner: SqlRunner, metricId: number): Promise<void> {
  const rows = (await runner.query(
    `SELECT m.name FROM life_metric_inputs i JOIN life_metrics m ON m.id = i.metric_id
      WHERE i.input_metric_id = $1 ORDER BY m.position, m.id`,
    [metricId],
  )) as { name: string }[];
  if (rows.length > 0) {
    throw apiError(ConflictException, 'LIFE_METRIC_USED_IN_FORMULA', `Read by ${rows.map((row) => row.name).join(', ')}`);
  }
}
