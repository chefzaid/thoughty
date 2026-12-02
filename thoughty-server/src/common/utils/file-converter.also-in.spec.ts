import {
  generateCsvFile,
  generateJsonFile,
  generateMarkdownFile,
  generateTextFile,
  parseJsonFile,
  parseMarkdownFile,
  parseTextFile,
} from './file-converter.util';
import { renderArchiveEntry } from './markdown-archive.util';

const trip = {
  date: '2026-10-27', index: 1, title: 'Coast', tags: ['trip'], content: 'The coast.', format: 'plain' as const,
  diaryName: 'Travel', alsoIn: ['Family', 'Notes'],
};
const home = { date: '2026-10-27', index: 2, tags: ['home'], content: 'Home again.', format: 'plain' as const, diaryName: 'Mine' };

/** Exports list every diary of an entry (ADR 0027); importing reads past the other diaries for now. */
describe('exports naming an entry’s other diaries', () => {
  it('JSON writes them, only for an entry in several diaries', () => {
    const file = generateJsonFile([trip, home]);
    const [first, second] = JSON.parse(file).entries;

    expect(first).toMatchObject({ diary: 'Travel', alsoIn: ['Family', 'Notes'] });
    expect(second).not.toHaveProperty('alsoIn');
    expect(parseJsonFile(file)[0]).toMatchObject({ diaryName: 'Travel', content: 'The coast.' });
  });

  it('CSV adds an also_in column only when an entry is in several diaries', () => {
    const [header, firstRow] = generateCsvFile([trip, home]).split('\r\n');
    const columns = header.split(',');
    expect(firstRow.split(',')[columns.indexOf('also_in')]).toBe('Family;Notes');
    expect(generateCsvFile([home]).split('\r\n')[0]).not.toContain('also_in');
  });

  it('Markdown and the text format write them as metadata, which importing reads past', () => {
    const markdown = generateMarkdownFile([trip]);
    expect(markdown).toContain('**Diary:** Travel | **Also in:** Family, Notes');
    expect(parseMarkdownFile(markdown)).toEqual([expect.objectContaining({ title: 'Coast', diaryName: 'Travel', content: 'The coast.' })]);

    const text = generateTextFile([trip, home]);
    expect(text).toContain('--{diary:Travel}--{alsoIn:Family|Notes}');
    expect(parseTextFile(text)).toEqual([
      expect.objectContaining({ title: 'Coast', diaryName: 'Travel', content: 'The coast.' }),
      expect.objectContaining({ diaryName: 'Mine', content: 'Home again.' }),
    ]);
  });

  it('a Markdown archive’s front matter lists them', () => {
    const file = renderArchiveEntry({ ...trip, visibility: 'private', isFavorite: false, isArchived: false }, 'Travel', []);
    expect(file).toContain('diary: "Travel"\nalso_in: ["Family","Notes"]');
  });
});
