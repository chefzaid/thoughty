import { parseCsvRows } from './csv-reader.util';
import { normalizeEntryTitle, normalizeTimeOfDay } from './entry-order.util';
import { importedAlsoIn, importedVisibility, moodFields, type ParsedEntry } from './file-converter-entry.util';

/** The columns every CSV export writes, whatever its entries hold: a file without all of them is not Thoughty's. */
export const THOUGHTY_CSV_COLUMNS = [
  'date',
  'index',
  'time',
  'title',
  'mood',
  'feelings',
  'diary',
  'tags',
  'format',
  'word_count',
  'reading_time_minutes',
  'content',
] as const;

/** A CSV file whose first line is not the header Thoughty's CSV export writes. */
export class ForeignCsvError extends Error {}

const ENTRY_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The header of a CSV text as column names, or null when its first line does not hold every column Thoughty writes. */
function thoughtyColumns(header: readonly string[] | undefined): Map<string, number> | null {
  if (!header) {
    return null;
  }
  const columns = new Map(header.map((name, position) => [name.trim().toLowerCase(), position]));
  return THOUGHTY_CSV_COLUMNS.every((name) => columns.has(name)) ? columns : null;
}

/** Whether the first line of a text is the header of a Thoughty CSV export, so the import reads it as one. */
export function isThoughtyCsv(content: string): boolean {
  const firstLine = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/, 1)[0] ?? '';
  return thoughtyColumns(firstLine.split(',')) !== null;
}

/** The items of a list cell (`a;b;c`), as the export joins them: trimmed, none empty. */
function listCell(value: string | undefined): string[] {
  return (value ?? '').split(';').map((item) => item.trim()).filter(Boolean);
}

function flagCell(value: string | undefined): boolean {
  return /^(true|1)$/i.test((value ?? '').trim());
}

/**
 * The entries of a Thoughty CSV export (RFC 4180: quoted fields with commas, quotes and line breaks, a byte order
 * mark, CRLF or LF line breaks): date, number in the day, time, title, mood and feelings, diary and the other diaries
 * it was in, tags, visibility, favourite and archived marks, format and text. The writer (`author`), the sealing date
 * (an imported entry comes back open, as from the other formats) and the word count and reading time, which the text
 * gives again, are read past. A row without a valid date or text is left out.
 *
 * @throws ForeignCsvError when the first line is not Thoughty's header
 * @throws CsvSyntaxError when a quoted field is never closed
 */
export function parseCsvFile(content: string): ParsedEntry[] {
  const [header, ...rows] = parseCsvRows(content);
  const columns = thoughtyColumns(header);
  if (!columns) {
    throw new ForeignCsvError('The first line is not the header of a Thoughty CSV export');
  }
  const cell = (row: readonly string[], name: string): string | undefined => {
    const position = columns.get(name);
    return position === undefined ? undefined : row[position];
  };

  const entries: ParsedEntry[] = [];
  for (const [position, row] of rows.entries()) {
    const date = (cell(row, 'date') ?? '').trim();
    const text = (cell(row, 'content') ?? '').trim();
    if (!ENTRY_DATE.test(date) || Number.isNaN(Date.parse(date)) || !text) {
      continue;
    }
    const index = Number((cell(row, 'index') ?? '').trim());
    const title = normalizeEntryTitle(cell(row, 'title'));
    const time = normalizeTimeOfDay(cell(row, 'time'));
    const diary = (cell(row, 'diary') ?? '').trim();
    const visibility = importedVisibility((cell(row, 'visibility') ?? '').trim());
    entries.push({
      date,
      index: Number.isInteger(index) && index > 0 ? index : position + 1,
      ...(title && { title }),
      ...(time && { timeOfDay: time }),
      ...moodFields((cell(row, 'mood') ?? '').trim() || undefined, listCell(cell(row, 'feelings'))),
      tags: listCell(cell(row, 'tags')),
      content: text,
      format: (cell(row, 'format') ?? '').trim() === 'markdown' ? 'markdown' : 'plain',
      ...(visibility && { visibility }),
      ...(diary && { diaryName: diary }),
      ...importedAlsoIn(listCell(cell(row, 'also_in'))),
      ...(flagCell(cell(row, 'favorite')) && { isFavorite: true }),
      ...(flagCell(cell(row, 'archived')) && { isArchived: true }),
    });
  }
  return entries;
}
