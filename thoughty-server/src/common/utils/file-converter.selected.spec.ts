import { generateJsonFile, generateMarkdownFile, generateTextFile, parseJsonFile, parseMarkdownFile, parseTextFile } from './file-converter.util';
import { importedVisibility } from './file-converter-entry.util';

const shared = {
  date: '2026-11-29',
  index: 1,
  tags: ['family'],
  content: 'For the people I chose.',
  format: 'plain' as const,
  visibility: 'selected' as const,
};

describe('exports of entries shared with selected people', () => {
  it('reads public as public, private and selected as private, and anything else as no visibility', () => {
    expect(importedVisibility('public')).toBe('public');
    expect(importedVisibility('private')).toBe('private');
    expect(importedVisibility('selected')).toBe('private');
    expect(importedVisibility('friends')).toBeUndefined();
    expect(importedVisibility(undefined)).toBeUndefined();
  });

  it('writes the visibility as stored, and brings such an entry back private, since no file says who read it', () => {
    const json = generateJsonFile([shared], true);
    expect(JSON.parse(json).entries[0].visibility).toBe('selected');
    expect(parseJsonFile(json)[0].visibility).toBe('private');

    const markdown = generateMarkdownFile([shared], true);
    expect(markdown).toContain('**Visibility:** selected');
    expect(parseMarkdownFile(markdown)[0]).toMatchObject({ visibility: 'private', content: 'For the people I chose.' });

    const text = generateTextFile([shared], {}, true);
    expect(text).toContain('selected');
    expect(parseTextFile(text)[0]).toMatchObject({ visibility: 'private', tags: ['family'] });
  });
});
