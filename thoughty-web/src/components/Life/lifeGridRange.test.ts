import { describe, expect, it } from 'vitest';

import { fillPlan, isBlock, pastedBlock, pastePlan, rangeBetween, rangeHolds, rangeText, type GridRead } from './lifeGridRange';
import type { GridCell, GridRow } from './LifeValueGrid';
import { metric } from './life.test-helpers';

const mood = metric({ id: 1, name: 'Mood' });
const cell = (period: string, saved = '', readOnly = false): GridCell => ({ metric: mood, period, label: `Mood, ${period}`, saved, readOnly });
/** Two years of three months: 2025 holds 4 and 2 (the third worked out), 2026 is empty, with a missing third period. */
const rows: GridRow[] = [
  { key: '2025', header: '2025', cells: [cell('2025-01', '4'), cell('2025-02', '2'), cell('2025-03', '8', true)] },
  { key: '2026', header: '2026', cells: [cell('2026-01'), cell('2026-02', 'a\tb'), null] },
];
const read = (_cell: GridCell, text: string): GridRead => {
  if (text.trim() === '') return { kind: 'empty' };
  return /^\d$/.test(text) ? { kind: 'value', value: { value: Number(text), text: null, notApplicable: false } } : { kind: 'invalid', problem: `not ${text}` };
};
const periods = (plan: ReturnType<typeof pastePlan> | null) => plan && {
  writes: plan.writes.map((write) => [write.cell.period, write.value?.value ?? null]),
  refused: plan.refused.map((refusal) => [refusal.cell.period, refusal.problem]),
  skipped: plan.skipped.map((skipped) => skipped.period),
  beyond: plan.beyond,
};

describe('lifeGridRange', () => {
  it('draws a block either way and copies it as tab-separated rows', () => {
    const range = rangeBetween([1, 2], [0, 0]);
    expect(range).toEqual({ top: 0, left: 0, bottom: 1, right: 2 });
    expect(rangeHolds(range, 1, 1)).toBe(true);
    expect(rangeHolds(range, 2, 1)).toBe(false);
    expect(rangeText(rows, range)).toBe('4\t2\t8\r\n\t"a\tb"\t');
  });

  it('reads a block copied from a spreadsheet, and tells it from one value', () => {
    expect(pastedBlock('1\t2\r\n3\t"x\ty"\r\n')).toEqual([['1', '2'], ['3', 'x\ty']]);
    expect(pastedBlock('"open\t1\n2')).toEqual([['"open', '1'], ['2']]);
    expect(isBlock('5\n')).toBe(false);
    expect(isBlock('5\t6')).toBe(true);
    expect(isBlock('5\r\n6')).toBe(true);
  });

  it('pastes from the block’s top left: values written, empties clearing, refusals, cells not typed in and beyond the grid', () => {
    expect(periods(pastePlan(rows, rangeBetween([0, 0], [0, 0]), [['', '7', '9', '1'], ['x', '', '5']], read))).toEqual({
      writes: [['2025-01', null], ['2025-02', 7], ['2026-02', null]],
      refused: [['2026-01', 'not x']],
      skipped: ['2025-03'],
      beyond: 2,
    });
  });

  it('pastes one value into every cell of a block', () => {
    expect(periods(pastePlan(rows, rangeBetween([0, 0], [1, 1]), [['3']], read))?.writes).toEqual([['2025-01', 3], ['2025-02', 3], ['2026-01', 3], ['2026-02', 3]]);
  });

  it('fills down and right from the first row or column of a block, or from the one before a single row or column', () => {
    expect(periods(fillPlan(rows, rangeBetween([0, 0], [1, 1]), 'down', read))?.writes).toEqual([['2026-01', 4], ['2026-02', 2]]);
    expect(periods(fillPlan(rows, rangeBetween([1, 0], [1, 1]), 'down', read))?.writes).toEqual([['2026-01', 4], ['2026-02', 2]]);
    expect(periods(fillPlan(rows, rangeBetween([0, 0], [0, 2]), 'right', read))).toEqual({ writes: [['2025-02', 4]], refused: [], skipped: ['2025-03'], beyond: 0 });
    expect(periods(fillPlan(rows, rangeBetween([0, 1], [0, 1]), 'right', read))?.writes).toEqual([['2025-02', 4]]);
    expect(fillPlan(rows, rangeBetween([0, 0], [0, 1]), 'down', read)).toBeNull();
    expect(fillPlan(rows, rangeBetween([0, 0], [1, 0]), 'right', read)).toBeNull();
  });
});
