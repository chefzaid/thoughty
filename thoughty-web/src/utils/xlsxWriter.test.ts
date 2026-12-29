import { beforeAll, describe, expect, it } from 'vitest';

import { nodeBlobClass } from '../test/nodeBlob';
import { readXlsx } from './xlsxReader';
import { buildXlsxWorkbook, XLSX_MIME_TYPE } from './xlsxWriter';
import { readZipEntries } from './zipReader';

let NodeBlob: typeof Blob;
beforeAll(async () => {
  NodeBlob = await nodeBlobClass();
});

describe('xlsxWriter', () => {
  it('writes a multi-sheet OOXML workbook that readXlsx reads back identically', async () => {
    const bytes = buildXlsxWorkbook([
      {
        name: 'Values',
        rows: [
          ['Area', 'Metric', 'Period', 'Value'],
          ['Health', 'Happiness', '2025-01', '4'],
          ['Work & Life', 'Notes <test>', '2025-02', '=SUM(A1:A2) & "quotes"\u0007'],
        ],
      },
      {
        name: 'Log items',
        rows: [
          ['Area', 'Log', 'Title'],
          ['Été & voyages', 'Trips', 'Lisbon'],
        ],
      },
    ]);

    const blob = new NodeBlob([bytes as BlobPart], { type: XLSX_MIME_TYPE });
    const entries = await readZipEntries(blob);
    expect(entries.map((entry) => entry.name)).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
      'xl/sharedStrings.xml',
    ]);

    const parsed = await readXlsx(blob);
    expect(parsed.sheets).toEqual([
      {
        name: 'Values',
        rows: [
          ['Area', 'Metric', 'Period', 'Value'],
          ['Health', 'Happiness', '2025-01', '4'],
          ['Work & Life', 'Notes <test>', '2025-02', '=SUM(A1:A2) & "quotes"'],
        ],
      },
      {
        name: 'Log items',
        rows: [
          ['Area', 'Log', 'Title'],
          ['Été & voyages', 'Trips', 'Lisbon'],
        ],
      },
    ]);
  });

  it('sanitizes sheet names for Excel rules (forbidden chars, 31-char limit and duplicates)', async () => {
    const bytes = buildXlsxWorkbook([
      { name: "  'A/B:C*D?E[F]G'  ", rows: [['x']] },
      { name: 'VeryLongWorksheetTitleThatExceedsThirtyOneCharacters', rows: [['y']] },
      { name: 'VeryLongWorksheetTitleThatExceedsThirtyOneCharacters', rows: [['z']] },
      { name: '???', rows: [['w']] },
    ]);

    const parsed = await readXlsx(new NodeBlob([bytes as BlobPart]));
    expect(parsed.sheets.map((sheet) => sheet.name)).toEqual([
      'A B C D E F G',
      'VeryLongWorksheetTitleThatExcee',
      'VeryLongWorksheetTitleThatE (2)',
      'Sheet4',
    ]);
    expect(parsed.sheets.every((sheet) => sheet.name.length <= 31)).toBe(true);
  });
});
