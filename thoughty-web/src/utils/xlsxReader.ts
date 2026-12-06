import { readZipEntries, readZipText, safeZipPath, ZipFormatError, type ZipEntry } from './zipReader';

/** A sheet of a workbook: its name and its cells' values as text, by row and column from A1 (empty where none). */
export interface SheetTable {
  readonly name: string;
  readonly rows: string[][];
}

/** The workbook cannot be read: not an Excel workbook (`.xlsx`), damaged, encrypted, or past a limit. */
export class XlsxError extends Error {
  constructor(readonly reason: 'invalid' | 'tooLarge') {
    super(reason);
  }
}

/** The limits a workbook is read within, checked before anything is unpacked (ADR 0029 › Bringing history in). */
export const XLSX_LIMITS = {
  /** Files in the archive: a workbook holds a few dozen. */
  maxEntries: 2000,
  maxDirectoryBytes: 1024 * 1024,
  /** Each XML part, unpacked (its declared size, which the ZIP reader holds it to). */
  maxPartBytes: 32 * 1024 * 1024,
  /** Cells read from one sheet. */
  maxCells: 200_000,
} as const;

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELATIONSHIPS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const WORKSHEET_TYPE = /\/worksheet$/;

/** An XML part read into an inert document (no script runs, no entity or external file is ever fetched). */
function xml(text: string): Document {
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.getElementsByTagName('parsererror').length > 0) throw new XlsxError('invalid');
  return document;
}

/** The elements of a name in the spreadsheet namespace (or none, as some writers leave it out). */
function elements(parent: Document | Element, name: string): Element[] {
  const named = parent.getElementsByTagNameNS(MAIN, name);
  return [...(named.length > 0 ? named : parent.getElementsByTagName(name))];
}

/** A cell reference's column (`B5` is 1) and row (`B5` is 4), from zero. */
export function cellPosition(reference: string): { row: number; col: number } | null {
  const match = /^([A-Z]{1,3})(\d{1,7})$/.exec(reference);
  if (!match) return null;
  const col = [...(match[1] ?? '')].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  return { row: Number(match[2]) - 1, col };
}

/** A cell's name in a sheet (column 1 and row 4 are `B5`). */
export function cellName(row: number, col: number): string {
  let letters = '';
  for (let rest = col + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters;
  return `${letters}${row + 1}`;
}

/** A number as Excel shows it: 15 significant digits, so `72.400000000000006` is `72.4`. */
const excelNumber = (text: string): string => {
  const number = Number(text);
  return Number.isFinite(number) ? String(Number(number.toPrecision(15))) : text;
};

/** A cell's text: a shared or inline string, a number as Excel shows it, TRUE or FALSE as 1 or 0; an error is empty. */
function cellText(cell: Element, shared: readonly string[]): string {
  const type = cell.getAttribute('t');
  const value = elements(cell, 'v')[0]?.textContent ?? '';
  switch (type) {
    case 's':
      return shared[Number(value)] ?? '';
    case 'inlineStr':
      return elements(cell, 't').map((text) => text.textContent ?? '').join('');
    case 'b':
      return value === '1' ? '1' : '0';
    case 'e':
      return '';
    case 'str':
      return value;
    default:
      return value === '' ? '' : excelNumber(value);
  }
}

/** The path of a part a relationship points to, from the folder of the part that names it. */
function resolvePart(folder: string, target: string): string | null {
  const joined = target.startsWith('/') ? target.slice(1) : `${folder}/${target}`;
  const parts: string[] = [];
  for (const segment of joined.split('/')) {
    if (segment === '..') parts.pop();
    else if (segment !== '.' && segment !== '') parts.push(segment);
  }
  const path = parts.join('/');
  return safeZipPath(path) ? path : null;
}

async function readPart(file: Blob, entries: ReadonlyMap<string, ZipEntry>, path: string): Promise<string | null> {
  const entry = entries.get(path);
  if (!entry) return null;
  if (entry.size > XLSX_LIMITS.maxPartBytes) throw new XlsxError('tooLarge');
  return readZipText(file, entry);
}

/** The rows of a worksheet, each as long as its longest; formulas give the value they last showed, never computed here. */
function sheetRows(document: Document, shared: readonly string[]): string[][] {
  const rows: string[][] = [];
  let read = 0;
  elements(document, 'row').forEach((rowElement, rowIndex) => {
    const rowNumber = Number(rowElement.getAttribute('r') ?? rowIndex + 1) - 1;
    elements(rowElement, 'c').forEach((cell, cellIndex) => {
      const position = cellPosition(cell.getAttribute('r') ?? '') ?? { row: rowNumber, col: cellIndex };
      read += 1;
      if (read > XLSX_LIMITS.maxCells || position.row >= XLSX_LIMITS.maxCells || position.col > 16_383) throw new XlsxError('tooLarge');
      const text = cellText(cell, shared);
      if (text === '') return;
      while (rows.length <= position.row) rows.push([]);
      const row = rows[position.row] ?? [];
      while (row.length < position.col) row.push('');
      row[position.col] = text;
      rows[position.row] = row;
    });
  });
  const width = Math.max(0, ...rows.map((row) => row.length));
  return rows.map((row) => [...row, ...Array.from({ length: width - row.length }, () => '')]);
}

/**
 * Reads the worksheets of an Excel workbook (`.xlsx`) in the browser, with the app's own ZIP reader (ADR 0020): only the
 * workbook, its shared strings and its worksheets are unpacked, each within `XLSX_LIMITS`, and read as inert XML. Dates
 * stay Excel's day numbers (see `excelDay`); `date1904` says which day they count from.
 */
export async function readXlsx(file: Blob): Promise<{ sheets: SheetTable[]; date1904: boolean }> {
  let listed: ZipEntry[];
  try {
    listed = await readZipEntries(file, { maxEntries: XLSX_LIMITS.maxEntries, maxDirectoryBytes: XLSX_LIMITS.maxDirectoryBytes });
  } catch (error) {
    throw new XlsxError(error instanceof ZipFormatError ? 'invalid' : 'tooLarge');
  }
  const entries = new Map(listed.filter((entry) => entry.utf8Name && !entry.symlink).map((entry) => [entry.name, entry]));
  try {
    const workbookText = await readPart(file, entries, 'xl/workbook.xml');
    const relationsText = await readPart(file, entries, 'xl/_rels/workbook.xml.rels');
    if (!workbookText || !relationsText) throw new XlsxError('invalid');
    const workbook = xml(workbookText);
    const relations = new Map([...xml(relationsText).getElementsByTagName('Relationship')]
      .filter((relation) => WORKSHEET_TYPE.test(relation.getAttribute('Type') ?? ''))
      .map((relation) => [relation.getAttribute('Id') ?? '', resolvePart('xl', relation.getAttribute('Target') ?? '')]));
    const sharedText = await readPart(file, entries, 'xl/sharedStrings.xml');
    const shared = sharedText ? elements(xml(sharedText), 'si').map((item) => elements(item, 't').map((text) => text.textContent ?? '').join('')) : [];
    const date1904 = ['1', 'true'].includes(elements(workbook, 'workbookPr')[0]?.getAttribute('date1904') ?? '');
    const sheets: SheetTable[] = [];
    for (const sheet of elements(workbook, 'sheet')) {
      const path = relations.get(sheet.getAttributeNS(RELATIONSHIPS, 'id') ?? sheet.getAttribute('r:id') ?? '');
      const text = path ? await readPart(file, entries, path) : null;
      if (text) sheets.push({ name: sheet.getAttribute('name') ?? '', rows: sheetRows(xml(text), shared) });
    }
    if (sheets.length === 0) throw new XlsxError('invalid');
    return { sheets, date1904 };
  } catch (error) {
    if (error instanceof XlsxError) throw error;
    throw new XlsxError('invalid');
  }
}

/** The day (`YYYY-MM-DD`) an Excel day number stands for, counted from 1900 (or 1904 in `date1904` workbooks). */
export function excelDay(serial: number, date1904 = false): string | null {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2_958_465) return null;
  // Excel counts 29 February 1900, which never was: day 60 and on start from 30 December 1899
  const origin = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, serial < 60 ? 31 : 30);
  return new Date(origin + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10);
}
