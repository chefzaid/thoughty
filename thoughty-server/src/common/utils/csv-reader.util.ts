/** A field opened with a quote is never closed: the file was cut or is not CSV. */
export class CsvSyntaxError extends Error {}

/**
 * The rows of a CSV text (RFC 4180): fields separated by commas, rows by CRLF, LF or CR, and a field in double quotes
 * holding commas, line breaks and doubled quotes. A byte order mark at the start is dropped, and so is the line break
 * after the last row. Quotes inside an unquoted field are kept as they are, as spreadsheets read them.
 */
export function parseCsvRows(text: string): string[][] {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;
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
    } else if (character === ',') {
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
    throw new CsvSyntaxError('A quoted field is never closed');
  }
  if (fieldStarted || row.length > 0) {
    endRow();
  }
  return rows;
}
