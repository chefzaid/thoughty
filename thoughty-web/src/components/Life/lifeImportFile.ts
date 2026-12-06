import { DelimitedTextError, guessDelimiter, parseDelimited } from '../../utils/delimitedText';
import { readXlsx, XlsxError, type SheetTable } from '../../utils/xlsxReader';

/** The largest spreadsheet read, as the text import's limit (ADR 0029 › Bringing history in). */
export const LIFE_IMPORT_MAX_MB = 5;
const MIB = 1024 * 1024;

/** A spreadsheet read in the browser: its sheets (one for a CSV file), and which day Excel's day numbers count from. */
export interface Spreadsheet {
  readonly sheets: readonly SheetTable[];
  readonly date1904: boolean;
}

/** Why a file could not be read: not a CSV or Excel file, larger than the limit, damaged, or without any cell. */
export type SpreadsheetProblem = 'type' | 'tooLarge' | 'invalid' | 'empty';

const isExcel = (file: File) => /\.xlsx$/i.test(file.name) || file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const isText = (file: File) => /\.(csv|tsv|txt)$/i.test(file.name) || ['text/csv', 'text/tab-separated-values', 'text/plain'].includes(file.type);

/**
 * Reads a CSV (comma or semicolon, as spreadsheets write it), tab-separated or Excel (`.xlsx`) file in the browser; nothing
 * of the file is sent, only the values chosen from it. A file over the limit is refused before it is read.
 */
export async function readSpreadsheet(file: File): Promise<Spreadsheet | { problem: SpreadsheetProblem }> {
  if (!isExcel(file) && !isText(file)) return { problem: 'type' };
  if (file.size > LIFE_IMPORT_MAX_MB * MIB) return { problem: 'tooLarge' };
  try {
    const read = isExcel(file)
      ? await readXlsx(file)
      : await file.text().then((text) => ({
          sheets: [{ name: file.name.replace(/\.[^.]+$/, ''), rows: parseDelimited(text, /\.tsv$/i.test(file.name) ? '\t' : guessDelimiter(text)) }],
          date1904: false,
        }));
    const sheets = read.sheets.filter((sheet) => sheet.rows.some((row) => row.some((cell) => cell.trim() !== '')));
    return sheets.length > 0 ? { sheets, date1904: read.date1904 } : { problem: 'empty' };
  } catch (error) {
    if (error instanceof XlsxError) return { problem: error.reason };
    if (error instanceof DelimitedTextError) return { problem: 'invalid' };
    throw error;
  }
}
