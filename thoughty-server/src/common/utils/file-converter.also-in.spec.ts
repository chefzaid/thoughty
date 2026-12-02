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

/** Exports list every diary of an entry (ADR 0027), and importing reads the other diaries back. */
describe('exports naming an entry’s other diaries', () => {
  it('JSON writes them, only for an entry in several diaries', () => {
    const file = generateJsonFile([trip, home]);
    const [first, second] = JSON.parse(file).entries;

    expect(first).toMatchObject({ diary: 'Travel', alsoIn: ['Family', 'Notes'] });
    expect(second).not.toHaveProperty('alsoIn');
    const [parsed, parsedHome] = parseJsonFile(file);
    expect(parsed).toMatchObject({ diaryName: 'Travel', alsoIn: ['Family', 'Notes'], content: 'The coast.' });
    expect(parsedHome).not.toHaveProperty('alsoIn');
  });

  it('JSON import keeps only distinct names, trimmed, and none that is not text', () => {
    const file = JSON.stringify([{ date: '2026-10-27', content: 'x', alsoIn: [' Family ', 'Family', '', 4, 'Notes'] }, { date: '2026-10-28', content: 'y', alsoIn: 'Family' }]);
    const [first, second] = parseJsonFile(file);
    expect(first.alsoIn).toEqual(['Family', 'Notes']);
    expect(second).not.toHaveProperty('alsoIn');
  });

  it('CSV adds an also_in column only when an entry is in several diaries', () => {
    const [header, firstRow] = generateCsvFile([trip, home]).split('\r\n');
    const columns = header.split(',');
    expect(firstRow.split(',')[columns.indexOf('also_in')]).toBe('Family;Notes');
    expect(generateCsvFile([home]).split('\r\n')[0]).not.toContain('also_in');
  });

  it('Markdown and the text format write them as metadata, which importing reads back', () => {
    const markdown = generateMarkdownFile([trip, home]);
    expect(markdown).toContain('**Diary:** Travel | **Also in:** Family, Notes');
    const [first, second] = parseMarkdownFile(markdown);
    expect(first).toEqual(expect.objectContaining({ title: 'Coast', diaryName: 'Travel', alsoIn: ['Family', 'Notes'], content: 'The coast.' }));
    expect(second).not.toHaveProperty('alsoIn');
    // An empty list is not metadata, so the line stays the entry's text
    expect(parseMarkdownFile('# 2026-10-27\n\n**Also in:**  \n\nText')[0]?.content).toBe('**Also in:**  \n\nText');

    const text = generateTextFile([trip, home]);
    expect(text).toContain('--{diary:Travel}--{alsoIn:Family|Notes}');
    expect(parseTextFile(text)).toEqual([
      expect.objectContaining({ title: 'Coast', diaryName: 'Travel', alsoIn: ['Family', 'Notes'], content: 'The coast.' }),
      expect.not.objectContaining({ alsoIn: expect.anything() }),
    ]);
    expect(parseTextFile(text)[1]).toMatchObject({ diaryName: 'Mine', content: 'Home again.', format: 'plain' });
    // The fields after it still read as before
    expect(parseTextFile('---2026-10-27--[a]--{alsoIn:Family}{md}--{mood:4}--{title:Coast}\nText\n')[0]).toMatchObject({
      alsoIn: ['Family'], format: 'markdown', mood: 4, title: 'Coast',
    });
  });

  it('a Markdown archive’s front matter lists them', () => {
    const file = renderArchiveEntry({ ...trip, visibility: 'private', isFavorite: false, isArchived: false }, 'Travel', []);
    expect(file).toContain('diary: "Travel"\nalso_in: ["Family","Notes"]');
  });
});
