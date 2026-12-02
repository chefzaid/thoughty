import { CsvSyntaxError, parseCsvRows } from './csv-reader.util';

describe('parseCsvRows', () => {
  it('reads quoted fields with commas, doubled quotes and line breaks of every kind inside', () => {
    const text = 'date,content\r\n2024-01-15,"Line one, still\r\n""quoted""\nand\rmore"\r\n2024-01-16,plain\r\n';
    expect(parseCsvRows(text)).toEqual([
      ['date', 'content'],
      ['2024-01-15', 'Line one, still\r\n"quoted"\nand\rmore'],
      ['2024-01-16', 'plain'],
    ]);
  });

  it('drops a byte order mark and reads LF and CR line breaks, without an empty last row', () => {
    expect(parseCsvRows('\uFEFFa,b\nc,d')).toEqual([['a', 'b'], ['c', 'd']]);
    expect(parseCsvRows('a,b\rc,d\r')).toEqual([['a', 'b'], ['c', 'd']]);
    expect(parseCsvRows('')).toEqual([]);
  });

  it('keeps empty fields, empty quoted fields and blank lines', () => {
    expect(parseCsvRows('a,,""\n\n,x,')).toEqual([['a', '', ''], [''], ['', 'x', '']]);
    expect(parseCsvRows('a,""')).toEqual([['a', '']]);
  });

  it('keeps a quote inside an unquoted field, and text after a closing quote, as spreadsheets do', () => {
    expect(parseCsvRows('say "hi",x\n"ab"c,d')).toEqual([['say "hi"', 'x'], ['abc', 'd']]);
  });

  it('refuses a quoted field that is never closed', () => {
    expect(() => parseCsvRows('date,content\n2024-01-15,"cut short')).toThrow(CsvSyntaxError);
  });
});
