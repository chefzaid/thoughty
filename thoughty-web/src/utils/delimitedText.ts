/** A field opened with a quote is never closed: the text was cut, or is not delimited text. */
export class DelimitedTextError extends Error {}

/**
 * The rows of delimited text (RFC 4180, as the API's `csv-reader.util.ts` reads a CSV file): fields separated by
 * `delimiter` (a comma, a semicolon or a tab), rows by CRLF, LF or CR, and a field in double quotes holding delimiters,
 * line breaks and doubled quotes. A byte order mark at the start is dropped, and so is the line break after the last
 * row. Quotes inside an unquoted field are kept as they are, as spreadsheets read them.
 */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const source = text.startsWith('﻿') ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let fieldStarted = false;

  const endField = () => {
    row.push(field);
    field = '';
    fieldStarted = false;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  for (let at = 0; at < source.length; at++) {
    const character = source[at];
    if (quoted) {
      if (character !== '"') {
        field += character;
      } else if (source[at + 1] === '"') {
        field += '"';
        at++;
      } else {
        quoted = false;
      }
      continue;
    }
    if (character === '"' && !fieldStarted) {
      quoted = true;
      fieldStarted = true;
    } else if (character === delimiter) {
      endField();
    } else if (character === '\r' || character === '\n') {
      if (character === '\r' && source[at + 1] === '\n') {
        at++;
      }
      endRow();
    } else {
      field += character;
      fieldStarted = true;
    }
  }
  if (quoted) {
    throw new DelimitedTextError('A quoted field is never closed');
  }
  if (fieldStarted || row.length > 0) {
    endRow();
  }
  return rows;
}

/** Rows as delimited text, as spreadsheets copy them: a field holding the delimiter, a quote or a line break is quoted. */
export function toDelimited(rows: readonly (readonly string[])[], delimiter: string): string {
  const quote = (field: string) => (field.includes(delimiter) || /["\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field);
  return rows.map((row) => row.map(quote).join(delimiter)).join('\r\n');
}

/**
 * The delimiter a CSV file most likely uses, from its first line holding one (a title may stand alone above): a
 * semicolon when that line holds at least as many of them as commas (as spreadsheets write CSV where the comma is the
 * decimal mark, in French and Spanish), a tab when it holds tabs only, otherwise a comma.
 */
export function guessDelimiter(text: string): ',' | ';' | '\t' {
  const line = text.split(/\r\n|\r|\n/, 50).find((each) => /[,;\t]/.test(each)) ?? '';
  const count = (character: string) => line.split(character).length - 1;
  const [commas, semicolons, tabs] = [count(','), count(';'), count('\t')];
  if (tabs > 0 && commas === 0 && semicolons === 0) return '\t';
  return semicolons > 0 && semicolons >= commas ? ';' : ',';
}
