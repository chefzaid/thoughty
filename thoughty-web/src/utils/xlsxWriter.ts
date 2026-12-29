/**
 * Minimal zero-dependency Excel workbook (`.xlsx`) writer for browser exports. Writes standard OOXML parts packaged in
 * a stored ZIP archive (UTF-8 names, CRC-32) so Excel, LibreOffice Calc, Google Sheets and Thoughty's own `readXlsx`
 * open it directly without external libraries. Every cell is written as a shared string (`t="s"`), so user text
 * starting with `=`, `+`, `-` or `@` is never evaluated as a formula.
 */

export interface XlsxSheet {
  readonly name: string;
  readonly rows: readonly (readonly string[])[];
}

export const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const FORBIDDEN_SHEET_CHARS = /[\\/:*?[\]]/g;
const MAX_SHEET_NAME = 31;

function stripInvalidXmlControlChars(value: string): string {
  let result = '';
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code >= 0x20 || code === 0x09 || code === 0x0a || code === 0x0d) {
      result += value[index];
    }
  }
  return result;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) {
    value = (value & 1) !== 0 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value: string): string {
  return stripInvalidXmlControlChars(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function columnLetters(index: number): string {
  let letters = '';
  for (let rest = index + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters;
  }
  return letters;
}

/** Sanitizes worksheet titles to Excel's 31-character, forbidden-character and case-insensitive uniqueness rules. */
function uniqueSheetNames(sheets: readonly XlsxSheet[]): string[] {
  const used = new Set<string>();
  return sheets.map((sheet, index) => {
    const cleaned = stripInvalidXmlControlChars(sheet.name)
      .replaceAll(FORBIDDEN_SHEET_CHARS, ' ')
      .trim()
      .replace(/^'+|'+$/g, '')
      .slice(0, MAX_SHEET_NAME)
      .trim();
    const base = cleaned || `Sheet${index + 1}`;
    let candidate = base;
    for (let suffix = 2; used.has(candidate.toLowerCase()); suffix++) {
      const tag = ` (${suffix})`;
      candidate = `${base.slice(0, MAX_SHEET_NAME - tag.length).trimEnd()}${tag}`;
    }
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

function record(size: number, write: (view: DataView) => void): Uint8Array {
  const bytes = new Uint8Array(size);
  write(new DataView(bytes.buffer));
  return bytes;
}

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function buildStoredZip(files: readonly { name: string; data: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const body = encoder.encode(file.data);
    const checksum = crc32(body);

    localParts.push(
      record(30, (view) => {
        view.setUint32(0, 0x04034b50, true);
        view.setUint16(4, 20, true);
        view.setUint16(6, 0x0800, true); // UTF-8 filename
        view.setUint16(8, 0, true); // stored (no compression)
        view.setUint32(14, checksum, true);
        view.setUint32(18, body.length, true);
        view.setUint32(22, body.length, true);
        view.setUint16(26, name.length, true);
      }),
      name,
      body,
    );

    centralParts.push(
      record(46, (view) => {
        view.setUint32(0, 0x02014b50, true);
        view.setUint16(4, 20, true);
        view.setUint16(6, 20, true);
        view.setUint16(8, 0x0800, true);
        view.setUint16(10, 0, true);
        view.setUint32(16, checksum, true);
        view.setUint32(20, body.length, true);
        view.setUint32(24, body.length, true);
        view.setUint16(28, name.length, true);
        view.setUint32(42, offset, true);
      }),
      name,
    );

    offset += 30 + name.length + body.length;
  }

  const centralSize = centralParts.reduce((sum, chunk) => sum + chunk.length, 0);
  const endOfCentral = record(22, (view) => {
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(8, files.length, true);
    view.setUint16(10, files.length, true);
    view.setUint32(12, centralSize, true);
    view.setUint32(16, offset, true);
  });

  return concatBytes([...localParts, ...centralParts, endOfCentral]);
}

/** Builds a valid `.xlsx` workbook from one or more sheets of text cells. */
export function buildXlsxWorkbook(sheets: readonly XlsxSheet[]): Uint8Array {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Sheet1', rows: [] }];
  const names = uniqueSheetNames(safeSheets);
  const sharedStrings: string[] = [];
  const sharedIndex = new Map<string, number>();

  const intern = (text: string): number => {
    const existing = sharedIndex.get(text);
    if (existing !== undefined) return existing;
    const index = sharedStrings.length;
    sharedStrings.push(text);
    sharedIndex.set(text, index);
    return index;
  };

  const sheetFiles = safeSheets.map((sheet, sheetIdx) => {
    const rowsXml = sheet.rows.map((row, rowIndex) => {
      const cellsXml = row.map((cell, colIndex) => {
        if (cell === '') return '';
        const ref = `${columnLetters(colIndex)}${rowIndex + 1}`;
        return `<c r="${ref}" t="s"><v>${intern(cell)}</v></c>`;
      }).join('');
      return cellsXml ? `<row r="${rowIndex + 1}">${cellsXml}</row>` : '';
    }).join('');
    return {
      name: `xl/worksheets/sheet${sheetIdx + 1}.xml`,
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`,
    };
  });

  const contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
    + safeSheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    + '</Types>';

  const rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '</Relationships>';

  const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheets>'
    + names.map((name, index) => `<sheet name="${escapeXml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')
    + '</sheets></workbook>';

  const workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + safeSheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')
    + `<Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>`
    + '</Relationships>';

  const sst = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">`
    + sharedStrings.map((text) => `<si><t xml:space="preserve">${escapeXml(text)}</t></si>`).join('')
    + '</sst>';

  return buildStoredZip([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    ...sheetFiles,
    { name: 'xl/sharedStrings.xml', data: sst },
  ]);
}
