import { parseDelimited, toDelimited } from '../../utils/delimitedText';
import type { GridCell, GridRow } from './LifeValueGrid';
import type { LifeCellValue } from './lifeValues';

/** A cell of a grid by its row and column. */
export type GridPoint = readonly [row: number, col: number];

/** A block of cells, from its top left to its bottom right (inclusive). */
export interface GridRange {
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
}

/** What a cell's text says for its metric: a value (or not applicable), no data, or why the metric refuses it. */
export type GridRead =
  | { readonly kind: 'value'; readonly value: LifeCellValue }
  | { readonly kind: 'empty' }
  | { readonly kind: 'invalid'; readonly problem: string };

/** A cell to record: its value, or null to leave it without data. */
export interface GridWrite {
  readonly cell: GridCell;
  readonly value: LifeCellValue | null;
}

/**
 * What pasting or filling a block does: the cells written, those whose text their metric refuses (with why), those shown
 * but not typed in and left as they are (worked out, counted, fed, rolled up, an earlier definition's or outside the
 * dates), and how many values fell beyond the grid's periods.
 */
export interface GridEditPlan {
  readonly writes: readonly GridWrite[];
  readonly refused: readonly { readonly cell: GridCell; readonly problem: string }[];
  readonly skipped: readonly GridCell[];
  readonly beyond: number;
}

/** The block between two cells, whichever way it was drawn. */
export function rangeBetween([anchorRow, anchorCol]: GridPoint, [focusRow, focusCol]: GridPoint): GridRange {
  return {
    top: Math.min(anchorRow, focusRow),
    left: Math.min(anchorCol, focusCol),
    bottom: Math.max(anchorRow, focusRow),
    right: Math.max(anchorCol, focusCol),
  };
}

export const rangeHeight = (range: GridRange): number => range.bottom - range.top + 1;
export const rangeWidth = (range: GridRange): number => range.right - range.left + 1;
export const rangeHolds = (range: GridRange, row: number, col: number): boolean =>
  row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;

/** The cell at a point, or null where the grid has none (week 53 of a year of 52 weeks, or past its edge). */
const cellAt = (rows: readonly GridRow[], row: number, col: number): GridCell | null => rows[row]?.cells[col] ?? null;

/** A block's text as spreadsheets copy it: its rows on lines, its columns between tabs, each cell as shown. */
export function rangeText(rows: readonly GridRow[], range: GridRange): string {
  const lines: string[][] = [];
  for (let row = range.top; row <= range.bottom; row += 1) {
    const line: string[] = [];
    for (let col = range.left; col <= range.right; col += 1) line.push(cellAt(rows, row, col)?.saved ?? '');
    lines.push(line);
  }
  return toDelimited(lines, '\t');
}

/**
 * The block of text copied from a spreadsheet: rows on lines, columns between tabs, fields with tabs or line breaks in
 * quotes. Text that is not well formed is read line by line.
 */
export function pastedBlock(text: string): string[][] {
  try {
    return parseDelimited(text, '\t');
  } catch {
    return text.split(/\r\n|\r|\n/).map((line) => line.split('\t'));
  }
}

/** Whether pasted text is a block of several cells rather than one value typed into a cell. */
export const isBlock = (text: string): boolean => /[\t\r\n]/.test(text.replace(/(\r\n|\r|\n)$/, ''));

/**
 * What pasting a block from the range's top left does, cell by cell; a single value fills the whole range, as in a
 * spreadsheet. Each cell reads its text for its own metric; an empty one leaves its period without data, and changes
 * nothing where there was none.
 */
export function pastePlan(rows: readonly GridRow[], range: GridRange, block: readonly (readonly string[])[], read: (cell: GridCell, text: string) => GridRead): GridEditPlan {
  const single = block.length === 1 && block[0]?.length === 1;
  const height = single ? rangeHeight(range) : block.length;
  const writes: GridWrite[] = [];
  const refused: { cell: GridCell; problem: string }[] = [];
  const skipped: GridCell[] = [];
  let beyond = 0;
  for (let i = 0; i < height; i += 1) {
    const line = single ? Array.from({ length: rangeWidth(range) }, () => block[0]?.[0] ?? '') : block[i] ?? [];
    line.forEach((text, j) => {
      const cell = cellAt(rows, range.top + i, range.left + j);
      if (!cell) {
        if (text.trim() !== '') beyond += 1;
        return;
      }
      if (cell.readOnly) {
        skipped.push(cell);
        return;
      }
      const parsed = read(cell, text);
      if (parsed.kind === 'invalid') refused.push({ cell, problem: parsed.problem });
      else if (parsed.kind === 'value') writes.push({ cell, value: parsed.value });
      else if (cell.saved !== '') writes.push({ cell, value: null });
    });
  }
  return { writes, refused, skipped, beyond };
}

/**
 * Filling down or right, as a spreadsheet's Ctrl+D and Ctrl+R: the range's first row (or column) copied into the rest of
 * it, or, for a range one row high (one column wide), the row above (the column to its left) copied into it. The
 * source's cells are copied as they show, read again by each target's metric. Null when there is nothing to copy from.
 */
export function fillPlan(rows: readonly GridRow[], range: GridRange, direction: 'down' | 'right', read: (cell: GridCell, text: string) => GridRead): GridEditPlan | null {
  const down = direction === 'down';
  const span = down ? rangeHeight(range) : rangeWidth(range);
  const source = span > 1 ? (down ? range.top : range.left) : (down ? range.top - 1 : range.left - 1);
  if (source < 0) return null;
  const target: GridRange = down
    ? { ...range, top: span > 1 ? range.top + 1 : range.top }
    : { ...range, left: span > 1 ? range.left + 1 : range.left };
  const sourceText = (row: number, col: number) => cellAt(rows, down ? source : row, down ? col : source)?.saved ?? '';
  const block: string[][] = [];
  for (let row = target.top; row <= target.bottom; row += 1) {
    const line: string[] = [];
    for (let col = target.left; col <= target.right; col += 1) line.push(sourceText(row, col));
    block.push(line);
  }
  return pastePlan(rows, target, block, read);
}
