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

const byBen = { date: '2026-10-27', index: 1, title: 'Kite', tags: ['kite'], content: 'Ben mended the kite.', format: 'plain' as const, author: 'ben' };
const mine = { date: '2026-10-27', index: 2, tags: ['kite'], content: 'I flew it.', format: 'plain' as const };

/**
 * Exports of a whole shared diary say who wrote each entry (ADR 0026, slice 4); importing such a file reads that as
 * metadata and leaves it out, since the importer writes every entry they import.
 */
describe('exports naming each entry’s writer', () => {
  it('JSON writes an author, which importing leaves out', () => {
    const file = generateJsonFile([byBen, mine]);
    const [first, second] = JSON.parse(file).entries;

    expect(first).toMatchObject({ author: 'ben' });
    expect(second).not.toHaveProperty('author');
    expect(parseJsonFile(file)[0]).not.toHaveProperty('author');
  });

  it('CSV adds an author column only when the file names a writer', () => {
    const [header, firstRow] = generateCsvFile([byBen, mine]).split('\r\n');
    const columns = header.split(',');

    expect(firstRow.split(',')[columns.indexOf('author')]).toBe('ben');
    expect(generateCsvFile([mine]).split('\r\n')[0]).not.toContain('author');
  });

  it('Markdown and the text format write the writer as metadata, which importing reads and leaves out of the text', () => {
    const markdown = generateMarkdownFile([byBen]);
    expect(markdown).toContain('**Title:** Kite | **Tags:** `kite` | **Author:** ben');
    expect(parseMarkdownFile(markdown)).toEqual([expect.objectContaining({ title: 'Kite', tags: ['kite'], content: 'Ben mended the kite.' })]);

    const text = generateTextFile([byBen, mine]);
    expect(text).toContain('[kite]--{author:ben}--{title:Kite}');
    expect(parseTextFile(text)).toEqual([
      expect.objectContaining({ title: 'Kite', tags: ['kite'], content: 'Ben mended the kite.' }),
      expect.objectContaining({ tags: ['kite'], content: 'I flew it.' }),
    ]);
  });

  it('a Markdown archive’s front matter names the writer', () => {
    const file = renderArchiveEntry({ ...byBen, visibility: 'private', isFavorite: false, isArchived: false }, 'Family', []);
    expect(file).toContain('diary: "Family"\nauthor: "ben"');
  });
});
