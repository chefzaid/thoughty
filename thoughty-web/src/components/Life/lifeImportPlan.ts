import type { LifeMetric, LifeValue } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import type { WeekStart } from '../../utils/writersCalendar';
import type { ParsedLifeCell } from './lifeCells';
import { periodInRange, type LifeRange } from './lifeDates';
import type { ImportReading } from './lifeImportRead';
import { periodOfWhen } from './lifeImportWhen';
import { lifePeriodText } from './lifeStatsFormat';
import { lifeCellKey, type LifeCellValue } from './lifeValues';
import type { LifeValueWrite } from './useLife';

/** The most values one import records (50 requests of 200, the same again to take it back, within `importWrite`). */
export const LIFE_IMPORT_MAX_VALUES = 10_000;

/** The metric a source is matched to, with the dates it (and its area) is tracked within. */
export interface ImportTarget {
  readonly metric: LifeMetric;
  readonly range: LifeRange;
}

/** A value the import leaves out, by the cell it is in, and why. */
export interface ImportRefusal {
  readonly ref: string;
  readonly text: string;
}

/**
 * What importing would do: the values to record, how many are new, replace a value recorded or keep it (replacing is
 * off), are what the period already holds, fall in periods worked out from entries or a log, belong to sources left out,
 * and those refused with why.
 */
export interface ImportPlan {
  readonly writes: readonly LifeValueWrite[];
  readonly added: number;
  readonly replaced: number;
  readonly kept: number;
  readonly same: number;
  readonly worked: number;
  readonly unmatched: number;
  readonly refused: readonly ImportRefusal[];
}

interface PlanOptions {
  readonly reading: ImportReading;
  readonly targets: ReadonlyMap<string, ImportTarget>;
  /** What the matched metrics' periods hold now, by metric and period. */
  readonly existing: ReadonlyMap<string, LifeValue>;
  /** Reads a cell's text for its metric, as the grid does. */
  readonly read: (metric: LifeMetric, text: string) => ParsedLifeCell;
  readonly replace: boolean;
  readonly weekStart: WeekStart;
  readonly language: Language;
  readonly t: TranslationFunction;
}

const sameValue = (held: LifeValue, value: LifeCellValue) =>
  held.notApplicable === value.notApplicable && held.value === value.value && (held.text ?? null) === (value.text ?? null);

/**
 * Plans an import, cell by cell, with the grid's checks: the date read and turned into the metric's period, the period
 * within the metric's dates (and its area's), the text read for the metric's type and range. A period given twice keeps
 * the last value. Periods a counter counts or a log feeds are left as they are; an empty cell is never read, so an
 * import never clears a value.
 */
export function importPlan({ reading, targets, existing, read, replace, weekStart, language, t }: PlanOptions): ImportPlan {
  const refused: ImportRefusal[] = [];
  const counts = { added: 0, replaced: 0, kept: 0, same: 0, worked: 0, unmatched: 0 };
  const placed = reading.cells.map((cell) => {
    const target = targets.get(cell.source);
    const period = target && cell.when ? periodOfWhen(target.metric.frequency, cell.when, weekStart) : null;
    return { cell, target, period };
  });
  const last = new Map(placed.flatMap(({ target, period }, index) => (target && period ? [[lifeCellKey(target.metric.id, period), index] as const] : [])));
  const writes: LifeValueWrite[] = [];

  placed.forEach(({ cell, target, period }, index) => {
    if (!target) {
      counts.unmatched += 1;
      return;
    }
    const { metric } = target;
    const refuse = (problem: string) => {
      const when = period ? `, ${lifePeriodText(metric.frequency, period, language, t)}` : '';
      refused.push({ ref: cell.ref, text: t('lifeGridRefusal', { cell: `${cell.ref} · ${metric.name}${when}`, problem }) });
    };
    if (!cell.when || !period) {
      refuse(t(cell.when ? 'lifeImportWhenCoarse' : 'lifeImportWhenUnread'));
      return;
    }
    const key = lifeCellKey(metric.id, period);
    if (last.get(key) !== index || !periodInRange(metric.frequency, period, target.range)) {
      refuse(t(last.get(key) === index ? 'lifeImportOutside' : 'lifeImportTwice'));
      return;
    }
    const held = existing.get(key);
    if (held?.counted) {
      counts.worked += 1;
      return;
    }
    const parsed = read(metric, cell.text);
    if (parsed.kind === 'invalid') {
      refuse(t(parsed.problem.key, parsed.problem.params));
      return;
    }
    if (parsed.kind === 'empty') return;
    const value: LifeCellValue = parsed.kind === 'value' ? parsed.value : { value: null, text: null, notApplicable: true };
    if (held && sameValue(held, value)) counts.same += 1;
    else if (held && !replace) counts.kept += 1;
    else {
      counts[held ? 'replaced' : 'added'] += 1;
      writes.push({ metricId: metric.id, period, value });
    }
  });
  return { writes, refused, ...counts };
}
