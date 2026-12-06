import { beforeAll, describe, expect, it, vi } from 'vitest';

import { nodeBlobClass } from '../../test/nodeBlob';
import { buildXlsx } from '../../test/xlsxFixture';
import { LIFE_IMPORT_MAX_MB, readSpreadsheet } from './lifeImportFile';

// jsdom reads the workbook's XML; Node's own Blob streams its parts as browsers do
let NodeBlob: typeof Blob;
beforeAll(async () => {
  NodeBlob = await nodeBlobClass();
  vi.stubGlobal('Blob', NodeBlob);
});

/** A file as the file chooser gives it: a name, a type and its bytes. */
function picked(name: string, content: string | Uint8Array, type = '', size?: number): File {
  const blob = new NodeBlob([content as BlobPart], { type });
  if (size !== undefined) Object.defineProperty(blob, 'size', { value: size });
  return Object.assign(blob, { name, lastModified: 0, webkitRelativePath: '' }) as unknown as File;
}

describe('readSpreadsheet', () => {
  it('reads a CSV file with commas or semicolons, and a tab-separated one, as one sheet named after the file', async () => {
    await expect(readSpreadsheet(picked('history.csv', 'a,b\n1,"2,5"\n'))).resolves.toEqual({ sheets: [{ name: 'history', rows: [['a', 'b'], ['1', '2,5']] }], date1904: false });
    await expect(readSpreadsheet(picked('datos.csv', 'a;b\n1;2,5'))).resolves.toMatchObject({ sheets: [{ rows: [['a', 'b'], ['1', '2,5']] }] });
    await expect(readSpreadsheet(picked('copied.tsv', 'a,b\tc'))).resolves.toMatchObject({ sheets: [{ rows: [['a,b', 'c']] }] });
    await expect(readSpreadsheet(picked('notes', 'x', 'text/plain'))).resolves.toMatchObject({ sheets: [{ name: 'notes' }] });
  });

  it('reads an Excel workbook’s sheets that hold values', async () => {
    const book = await buildXlsx([{ name: 'Empty', rows: [[' ']] }, { name: 'Mood', rows: [['Year', 'Jan'], [2025, 4]] }]);
    await expect(readSpreadsheet(picked('book.xlsx', book))).resolves.toEqual({ sheets: [{ name: 'Mood', rows: [['Year', 'Jan'], ['2025', '4']] }], date1904: false });
  });

  it('refuses another type, a file over the limit, a damaged one and one without values', async () => {
    await expect(readSpreadsheet(picked('book.ods', 'x'))).resolves.toEqual({ problem: 'type' });
    await expect(readSpreadsheet(picked('big.csv', 'x', 'text/csv', LIFE_IMPORT_MAX_MB * 1024 * 1024 + 1))).resolves.toEqual({ problem: 'tooLarge' });
    await expect(readSpreadsheet(picked('book.xlsx', 'not a zip'))).resolves.toEqual({ problem: 'invalid' });
    await expect(readSpreadsheet(picked('open.csv', '"never closed'))).resolves.toEqual({ problem: 'invalid' });
    await expect(readSpreadsheet(picked('empty.csv', ' ,\n'))).resolves.toEqual({ problem: 'empty' });
  });
});
