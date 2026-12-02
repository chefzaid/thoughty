import { generateCsvFile } from './file-converter-csv.util';
import type { EntryData } from './file-converter-entry.util';
import { CsvSyntaxError } from './csv-reader.util';
import { ForeignCsvError, isThoughtyCsv, parseCsvFile, THOUGHTY_CSV_COLUMNS } from './file-converter-csv-import.util';

const entry = (overrides: Partial<EntryData> = {}): EntryData => ({
  date: '2024-01-15',
  index: 1,
  tags: [],
  content: 'Test entry',
  format: 'plain',
  ...overrides,
});

describe('CSV import of a Thoughty CSV export', () => {
  it('brings back every column the export writes, through quotes, commas and line breaks', () => {
    const exported = generateCsvFile(
      [
        entry({
          title: 'Early start, again',
          timeOfDay: '07:45',
          mood: 4,
          feelings: ['calm', 'hopeful'],
          diaryName: 'Work, mostly',
          alsoIn: ['Travel', 'Notes'],
          tags: ['journal', 'work'],
          visibility: 'public',
          format: 'markdown',
          isFavorite: true,
          isArchived: true,
          author: 'ana',
          sealedUntil: new Date('2030-01-01T00:00:00.000Z'),
          content: 'Line one, "quoted"\n\n- [x] Task done\n- [ ] Task open\n![Pier](attachment:12)',
        }),
        entry({ date: '2024-01-15', index: 2, content: 'Second of the day', visibility: 'selected' }),
        entry({ date: '2024-01-16', content: 'Plain\r\nwindows line' }),
      ],
      true,
    );

    expect(isThoughtyCsv(exported)).toBe(true);
    expect(parseCsvFile(exported)).toEqual([
      {
        date: '2024-01-15',
        index: 1,
        title: 'Early start, again',
        timeOfDay: '07:45',
        mood: 4,
        feelings: ['calm', 'hopeful'],
        diaryName: 'Work, mostly',
        alsoIn: ['Travel', 'Notes'],
        tags: ['journal', 'work'],
        visibility: 'public',
        format: 'markdown',
        isFavorite: true,
        isArchived: true,
        content: 'Line one, "quoted"\n\n- [x] Task done\n- [ ] Task open\n![Pier](attachment:12)',
      },
      { date: '2024-01-15', index: 2, tags: [], content: 'Second of the day', format: 'plain', visibility: 'private' },
      { date: '2024-01-16', index: 1, tags: [], content: 'Plain\r\nwindows line', format: 'plain', visibility: 'private' },
    ]);
  });

  it('writes the favourite and archived columns only when an entry has the mark', () => {
    expect(generateCsvFile([entry()])).not.toMatch(/favorite|archived/);
    const exported = generateCsvFile([entry({ isFavorite: true }), entry({ index: 2, content: 'Other' })]);
    expect(exported.split('\r\n')[0]).toContain(',favorite,format,');
    expect(exported).toContain(',true,plain,');
    expect(exported).toContain(',false,plain,');
    expect(exported.split('\r\n')[0]).not.toContain('archived');
  });

  it('reads a file a spreadsheet saved again: byte order mark, LF, TRUE and 1, columns moved, an extra column', () => {
    const file =
      '\uFEFFcontent,date,index,time,title,mood,feelings,diary,tags,format,word_count,reading_time_minutes,favorite,archived,note\n' +
      'Kept,2024-02-01,,8:05,,  ,,,a; b ;,plain,1,1,TRUE,1,mine\n' +
      ',2024-02-02,1,,,,,,,plain,0,0,,,\n' +
      'No date,,1,,,,,,,plain,2,1,,,\n' +
      'Bad date,2024-13-45,1,,,,,,,plain,2,1,,,\n';
    expect(parseCsvFile(file)).toEqual([
      { date: '2024-02-01', index: 1, timeOfDay: '08:05', tags: ['a', 'b'], content: 'Kept', format: 'plain', isFavorite: true, isArchived: true },
    ]);
  });

  it('refuses a CSV file without Thoughty’s header, and a damaged one', () => {
    expect(() => parseCsvFile('Date,Amount,Category\n2024-01-01,12.50,Food\n')).toThrow(ForeignCsvError);
    expect(() => parseCsvFile('')).toThrow(ForeignCsvError);
    expect(isThoughtyCsv('Date,Amount,Category')).toBe(false);
    expect(isThoughtyCsv('---2024-01-15--[a,b]\nText')).toBe(false);
    expect(() => parseCsvFile(`${THOUGHTY_CSV_COLUMNS.join(',')}\n2024-01-15,1,,,,,,,plain,1,1,"cut`)).toThrow(CsvSyntaxError);
  });
});
