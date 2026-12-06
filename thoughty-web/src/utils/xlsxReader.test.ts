import { beforeAll, describe, expect, it, vi } from 'vitest';

import { nodeBlobClass } from '../test/nodeBlob';
import { buildXlsx } from '../test/xlsxFixture';
import { buildZip } from '../test/zipFixture';
import { cellName, cellPosition, excelDay, readXlsx, XlsxError, XLSX_LIMITS } from './xlsxReader';

// jsdom reads the XML; Node's own Blob streams the ZIP's parts as browsers do
let NodeBlob: typeof Blob;
beforeAll(async () => {
  NodeBlob = await nodeBlobClass();
  vi.stubGlobal('Blob', NodeBlob);
});
const file = (bytes: Uint8Array | string) => new NodeBlob([bytes as BlobPart]);
const workbook = (sheet: string, extra: Record<string, string> = {}) => buildZip([
  { name: 'xl/workbook.xml', data: '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="One" sheetId="1" r:id="rId1"/></sheets></workbook>' },
  { name: 'xl/_rels/workbook.xml.rels', data: '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/../worksheets/one.xml"/></Relationships>' },
  { name: 'xl/worksheets/one.xml', data: sheet },
  ...Object.entries(extra).map(([name, data]) => ({ name, data })),
]);

describe('xlsxReader', () => {
  it('reads every worksheet in order: shared and inline strings, numbers as Excel shows them, booleans, and holes', async () => {
    const book = await buildXlsx([
      { name: 'Mood & more', rows: [['Year', 'Jan', 'Feb'], [2025, 3.5, true], [null, 70.400000000000006, { day: 45658 }]] },
      { name: 'Second', rows: [['x']] },
    ], { date1904: true });
    const { sheets, date1904 } = await readXlsx(file(book));
    expect(date1904).toBe(true);
    expect(sheets.map((sheet) => sheet.name)).toEqual(['Mood & more', 'Second']);
    expect(sheets[0]?.rows).toEqual([['Year', 'Jan', 'Feb'], ['2025', '3.5', '1'], ['', '70.4', '45658']]);
  });

  it('reads cells without references, inline strings, formulas’ last values and errors, without a shared strings part', async () => {
    const sheet = '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
      + '<row><c t="inlineStr"><is><t>Mo</t><r><t>od</t></r></is></c><c t="str"><f>A1</f><v>Mood</v></c></row>'
      + '<row r="3"><c r="C3" t="e"><v>#DIV/0!</v></c><c r="D3" t="b"><v>0</v></c></row></sheetData></worksheet>';
    const { sheets, date1904 } = await readXlsx(file(await workbook(sheet)));
    expect(date1904).toBe(false);
    expect(sheets[0]?.rows).toEqual([['Mood', 'Mood', '', ''], ['', '', '', ''], ['', '', '', '0']]);
  });

  it('refuses what is not a workbook, a damaged part, and a sheet past the limits', async () => {
    await expect(readXlsx(file('not a zip'))).rejects.toEqual(new XlsxError('invalid'));
    await expect(readXlsx(file(await buildZip([{ name: 'xl/workbook.xml', data: '<workbook/>' }])))).rejects.toEqual(new XlsxError('invalid'));
    await expect(readXlsx(file(await workbook('<worksheet><sheetData><row>')))).rejects.toEqual(new XlsxError('invalid'));
    await expect(readXlsx(file(await workbook('<worksheet/>', { 'xl/sharedStrings.xml': '<sst/>' })))).resolves.toMatchObject({ sheets: [{ name: 'One', rows: [] }] });
    const far = `<worksheet><sheetData><row r="1"><c r="A${XLSX_LIMITS.maxCells + 1}"><v>1</v></c></row></sheetData></worksheet>`;
    await expect(readXlsx(file(await workbook(far)))).rejects.toEqual(new XlsxError('tooLarge'));
    const big = await buildZip([{ name: 'xl/workbook.xml', data: 'x', declaredSize: XLSX_LIMITS.maxPartBytes + 1 }, { name: 'xl/_rels/workbook.xml.rels', data: 'x' }]);
    await expect(readXlsx(file(big))).rejects.toEqual(new XlsxError('tooLarge'));
    const many = await buildZip(Array.from({ length: XLSX_LIMITS.maxEntries + 1 }, (_, index) => ({ name: `f${index}`, data: '' })));
    await expect(readXlsx(file(many))).rejects.toEqual(new XlsxError('tooLarge'));
  });

  it('names cells as spreadsheets do, and reads Excel’s day numbers', () => {
    expect(cellPosition('B5')).toEqual({ row: 4, col: 1 });
    expect(cellPosition('AA10')).toEqual({ row: 9, col: 26 });
    expect(cellPosition('5B')).toBeNull();
    expect([cellName(0, 0), cellName(4, 1), cellName(9, 26), cellName(0, 701), cellName(0, 702)]).toEqual(['A1', 'B5', 'AA10', 'ZZ1', 'AAA1']);
    expect(excelDay(1)).toBe('1900-01-01');
    expect(excelDay(59)).toBe('1900-02-28');
    expect(excelDay(61)).toBe('1900-03-01');
    expect(excelDay(45658.75)).toBe('2025-01-01');
    expect(excelDay(0, true)).toBeNull();
    expect(excelDay(1, true)).toBe('1904-01-02');
    expect(excelDay(Number.NaN)).toBeNull();
  });
});
