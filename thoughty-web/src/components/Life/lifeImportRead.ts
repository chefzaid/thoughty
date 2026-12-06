import type { Language } from '../../utils/translations';
import { cellName } from '../../utils/xlsxReader';
import { monthOf, readWhen, type ImportWhen } from './lifeImportWhen';

/**
 * How a sheet holds its history (ADR 0029 › Bringing history in):
 * - `grid`: year × month grids as a spreadsheet keeps a monthly metric, a row per year and a column per month, one grid
 *   per metric, each under its name;
 * - `rows`: a row per period, its date in one column and a metric in each other column;
 * - `long`: a value per row, with its date, its metric's name and the value in three columns.
 */
export type ImportLayout = 'grid' | 'rows' | 'long';

/** Which columns a `rows` or `long` sheet reads, from zero. */
export interface ImportColumns {
  readonly date: number;
  readonly name: number;
  readonly value: number;
}

/** What one metric is matched to: a grid, a column, or a name in the metric column. */
export interface ImportSource {
  readonly key: string;
  /** As the sheet names it: the grid's title, the column's header, or the name. */
  readonly label: string;
  /** Where it is: the grid's first cell, the column's letter. */
  readonly where: string;
}

/** A value read from the sheet: the cell it is in, its source, when it is for (null when that cannot be read) and its text. */
export interface ImportCell {
  readonly ref: string;
  readonly source: string;
  readonly when: ImportWhen | null;
  readonly text: string;
}

export interface ImportReading {
  readonly sources: readonly ImportSource[];
  readonly cells: readonly ImportCell[];
}

const YEAR = /^\d{4}$/;
/** A grid's corner naming its column of years rather than its metric, in English, French or Spanish. */
const YEAR_WORDS = new Set(['year', 'years', 'annee', 'annees', 'an', 'ans', 'ano', 'anos']);
const yearWord = (text: string) => YEAR_WORDS.has(text.trim().toLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, ''));
const columnName = (col: number) => cellName(0, col).replace(/\d+$/, '');
const at = (rows: readonly (readonly string[])[], row: number, col: number) => rows[row]?.[col]?.trim() ?? '';

/** The first of 12 columns naming January to December in order, in a row; -1 when the row has none. */
function monthColumns(row: readonly string[]): number {
  for (let col = 0; col + 12 <= row.length; col += 1) {
    if (row.slice(col, col + 12).every((text, index) => monthOf(text) === index + 1)) return col;
  }
  return -1;
}

/** The grids of a sheet: a row of months, the years under it in the column before, its title in that column or above. */
function readGrids(rows: readonly (readonly string[])[]): ImportReading {
  const sources: ImportSource[] = [];
  const cells: ImportCell[] = [];
  rows.forEach((row, rowIndex) => {
    const first = monthColumns(row);
    if (first < 1) return;
    const yearCol = first - 1;
    const corner = at(rows, rowIndex, yearCol);
    const above = [rowIndex - 1, rowIndex - 2].map((index) => rows[index]?.find((text) => text.trim() !== '')?.trim() ?? '').find(Boolean);
    const key = `grid:${rowIndex}`;
    sources.push({ key, label: (corner && !YEAR.test(corner) && !yearWord(corner) ? corner : above) ?? '', where: cellName(rowIndex, yearCol) });
    for (let yearRow = rowIndex + 1; YEAR.test(at(rows, yearRow, yearCol)); yearRow += 1) {
      const year = Number(at(rows, yearRow, yearCol));
      for (let month = 1; month <= 12; month += 1) {
        const text = at(rows, yearRow, first + month - 1);
        if (text !== '') cells.push({ ref: cellName(yearRow, first + month - 1), source: key, when: { precision: 'month', year, month }, text });
      }
    }
  });
  return { sources, cells };
}

/** Whether the first row names the columns, rather than holding a first period. */
const hasHeader = (rows: readonly (readonly string[])[], date: number, language: Language) => readWhen(at(rows, 0, date), language) === null;

/** A row per period: each column but the date's is a metric. */
function readRows(rows: readonly (readonly string[])[], columns: ImportColumns, language: Language, date1904: boolean): ImportReading {
  const header = hasHeader(rows, columns.date, language);
  const width = Math.max(0, ...rows.map((row) => row.length));
  const sources: ImportSource[] = [];
  for (let col = 0; col < width; col += 1) {
    if (col === columns.date) continue;
    const name = header ? at(rows, 0, col) : '';
    if (!header || name !== '' || rows.some((row) => (row[col] ?? '').trim() !== '')) sources.push({ key: `col:${col}`, label: name, where: columnName(col) });
  }
  const cells = rows.slice(header ? 1 : 0).flatMap((row, index) => {
    const rowIndex = index + (header ? 1 : 0);
    const whenText = at(rows, rowIndex, columns.date);
    const when = readWhen(whenText, language, date1904);
    return sources.flatMap((source) => {
      const col = Number(source.key.slice(4));
      const text = (row[col] ?? '').trim();
      return text === '' ? [] : [{ ref: cellName(rowIndex, col), source: source.key, when, text }];
    });
  });
  return { sources, cells };
}

/** A value per row: the metric named in one column, the value in another. */
function readLong(rows: readonly (readonly string[])[], columns: ImportColumns, language: Language, date1904: boolean): ImportReading {
  const header = hasHeader(rows, columns.date, language);
  const sources = new Map<string, ImportSource>();
  const cells: ImportCell[] = [];
  rows.forEach((_row, rowIndex) => {
    if (header && rowIndex === 0) return;
    const name = at(rows, rowIndex, columns.name);
    const text = at(rows, rowIndex, columns.value);
    if (name === '' || text === '') return;
    const key = `name:${name.toLocaleLowerCase()}`;
    if (!sources.has(key)) sources.set(key, { key, label: name, where: cellName(rowIndex, columns.name) });
    cells.push({ ref: cellName(rowIndex, columns.value), source: key, when: readWhen(at(rows, rowIndex, columns.date), language, date1904), text });
  });
  return { sources: [...sources.values()], cells };
}

/** Reads a sheet in the chosen layout. */
export function readSheet(rows: readonly (readonly string[])[], layout: ImportLayout, columns: ImportColumns, language: Language, date1904 = false): ImportReading {
  if (layout === 'grid') return readGrids(rows);
  return layout === 'rows' ? readRows(rows, columns, language, date1904) : readLong(rows, columns, language, date1904);
}

/**
 * The layout a sheet most likely has, and its columns: grids when a row names the twelve months after a column of years;
 * otherwise a value per row when the column after the dates repeats a few names, holding no numbers; else a row per
 * period. The writer can change either.
 */
export function guessLayout(rows: readonly (readonly string[])[], language: Language): { layout: ImportLayout; columns: ImportColumns } {
  const columns = { date: 0, name: 1, value: 2 };
  if (rows.some((row) => monthColumns(row) >= 1)) return { layout: 'grid', columns };
  const body = rows.slice(hasHeader(rows, 0, language) ? 1 : 0);
  const names = body.map((row) => (row[1] ?? '').trim()).filter(Boolean);
  const distinct = new Set(names.map((name) => name.toLocaleLowerCase())).size;
  const words = names.every((name) => !/^[-+]?[\d.,\s]+$/.test(name));
  const long = names.length >= 2 && words && distinct < names.length && (rows[0]?.length ?? 0) >= 3;
  return { layout: long ? 'long' : 'rows', columns };
}

/** The columns of a sheet, by letter and header, to choose the date, name and value columns from. */
export function sheetColumns(rows: readonly (readonly string[])[]): { col: number; label: string }[] {
  const width = Math.max(0, ...rows.map((row) => row.length));
  return Array.from({ length: width }, (_, col) => ({ col, label: [columnName(col), at(rows, 0, col)].filter(Boolean).join(' · ') }));
}
