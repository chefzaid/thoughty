import { parseFrontMatter } from './front-matter.util';
import { archiveFilePosition, archiveFileReference, parseArchiveEntryFile } from './markdown-archive-import.util';
import { renderArchiveEntry, type ArchiveEntry, type ArchiveLink } from './markdown-archive.util';

const PATH = 'Travel/2024/2024-03-05 Sea day.md';
const base: ArchiveEntry = {
  date: '2024-03-05',
  content: 'A long day by the sea.',
  tags: [],
  format: 'markdown',
  visibility: 'private',
  isFavorite: false,
  isArchived: false,
};
const pier: ArchiveLink = { id: 5, path: 'attachments/2024-03-05-pier.png', name: 'pier [1].png', mimetype: 'image/png' };
const voice: ArchiveLink = { id: 6, path: 'attachments/2024-03-05-voice.webm', name: 'voice.webm', mimetype: 'audio/webm', transcript: 'First line\n\nsecond line' };
const note: ArchiveLink = { id: 7, path: 'attachments/2024-03-05-note.pdf', name: 'note.pdf', mimetype: 'application/pdf' };
const inArchive = (...links: ArchiveLink[]) => {
  const paths = new Set(links.map((link) => `Travel/2024/${link.path}`));
  return (path: string) => paths.has(path);
};

describe('parseArchiveEntryFile', () => {
  it('brings back every front matter field the export writes, the writer and the sealing date read past', () => {
    const markdown = renderArchiveEntry(
      {
        ...base,
        title: 'Sea "day"',
        timeOfDay: '08:30',
        mood: 4,
        feelings: ['calm', 'hopeful'],
        tags: ['travel', 'sea "side"'],
        visibility: 'selected',
        isFavorite: true,
        isArchived: true,
        sealedUntil: new Date('2030-01-01T00:00:00Z'),
        author: 'ben',
        alsoIn: ['Notes', 'Family: us'],
        content: '- [x] Swim\n- [ ] Dry off\n\n> A quote of my own',
      },
      'Travel "2024"',
      [],
    );

    expect(parseArchiveEntryFile(markdown, PATH, () => false)).toEqual({
      entry: {
        date: '2024-03-05',
        title: 'Sea "day"',
        timeOfDay: '08:30',
        mood: 4,
        feelings: ['calm', 'hopeful'],
        tags: ['travel', 'sea "side"'],
        format: 'markdown',
        visibility: 'private',
        diaryName: 'Travel "2024"',
        alsoIn: ['Notes', 'Family: us'],
        isFavorite: true,
        isArchived: true,
        content: '- [x] Swim\n- [ ] Dry off\n\n> A quote of my own',
      },
      files: [],
    });
  });

  it('takes the file links off the text, keeps the transcripts and names, and points placed pictures at their files', () => {
    const markdown = renderArchiveEntry(
      { ...base, content: 'Pier ![The \\[old\\] pier](attachment:5)\n\n\n\nEnd.' },
      'Travel',
      [pier, voice, note],
    );
    const parsed = parseArchiveEntryFile(markdown, PATH, inArchive(pier, voice, note));

    expect(parsed?.entry.content).toBe(`Pier ![The \\[old\\] pier](attachment:${archiveFileReference(0)})\n\n\n\nEnd.`);
    expect(parsed?.files).toEqual([
      { path: 'Travel/2024/attachments/2024-03-05-pier.png', name: 'pier [1].png', mimetype: 'image/png' },
      { path: 'Travel/2024/attachments/2024-03-05-voice.webm', name: 'voice.webm', mimetype: 'audio/webm', transcript: 'First line\n\nsecond line' },
      { path: 'Travel/2024/attachments/2024-03-05-note.pdf', name: 'note.pdf', mimetype: 'application/pdf' },
    ]);
  });

  it('brings back an entry with files and no text, and a plain entry whose picture link is its own text', () => {
    const onlyFiles = parseArchiveEntryFile(renderArchiveEntry({ ...base, content: '' }, null, [pier]), PATH, inArchive(pier));
    expect(onlyFiles?.entry.content).toBe('');
    expect(onlyFiles?.files).toHaveLength(1);

    const plain = parseArchiveEntryFile(
      renderArchiveEntry({ ...base, format: 'plain', content: 'Raw ![x](attachment:5)' }, null, [pier]),
      PATH,
      inArchive(pier),
    );
    expect(plain?.entry).toMatchObject({ format: 'plain', content: 'Raw ![x](attachment:5)' });
    expect(plain?.files.map((file) => file.name)).toEqual(['pier [1].png']);
  });

  it('reads an archive written before the files were listed, by its links and their extensions', () => {
    const markdown = [
      '---',
      'date: 2024-03-05',
      'tags: ["sea"]',
      'visibility: public',
      'format: markdown',
      '---',
      '',
      'Pier ![The pier](<attachments/2024-03-05-pier.png>) and ![Elsewhere](<https://example.com/x.png>)',
      '',
      '[voice.webm](<attachments/2024-03-05-voice.webm>)',
      '',
      '> Hello',
      '',
    ].join('\n');
    const parsed = parseArchiveEntryFile(markdown, PATH, inArchive(pier, voice));

    expect(parsed?.entry).toMatchObject({
      visibility: 'public',
      content: `Pier ![The pier](attachment:${archiveFileReference(0)}) and ![Elsewhere](<https://example.com/x.png>)`,
    });
    expect(parsed?.files).toEqual([
      { path: 'Travel/2024/attachments/2024-03-05-pier.png', name: '2024-03-05-pier.png', mimetype: 'image/png' },
      { path: 'Travel/2024/attachments/2024-03-05-voice.webm', name: 'voice.webm', mimetype: 'video/webm', transcript: 'Hello' },
    ]);
  });

  it('never points at a file outside the archive or one it does not hold, and keeps those links as text', () => {
    const markdown = [
      '---',
      'date: 2024-03-05',
      'attachments: [{"path":"../../../etc/passwd","name":"x"},{"path":"/etc/passwd"},{"path":"attachments/missing.png"},"junk"]',
      '---',
      '',
      'Text',
      '',
      '![x](<../../../etc/passwd>)',
    ].join('\n');
    const parsed = parseArchiveEntryFile(markdown, PATH, (path) => !path.includes('missing'));
    expect(parsed?.files).toEqual([]);
    expect(parsed?.entry.content).toBe('Text\n\n![x](<../../../etc/passwd>)');
  });

  it('reads front matter a Markdown editor wrote back: block lists, single quotes, plain lists, CRLF', () => {
    const markdown = "\uFEFF---\r\ntitle: 'It''s here'\r\ndate: 2024-03-05\r\ntime: 8:05\r\ntags:\r\n  - sea\r\n  - sun\r\nfeelings: [calm, tired]\r\nmood: '3'\r\nformat: plain\r\nfavorite: false\r\n---\r\n\r\nBody\r\n";
    expect(parseArchiveEntryFile(markdown, 'a.md', () => false)?.entry).toEqual({
      date: '2024-03-05',
      title: "It's here",
      timeOfDay: '08:05',
      mood: 3,
      feelings: ['calm', 'tired'],
      tags: ['sea', 'sun'],
      format: 'plain',
      content: 'Body',
    });
  });

  it('is null for a file that is not an entry: the README, a note without a date, an empty entry', () => {
    expect(parseArchiveEntryFile('# Thoughty export\n\nExported on 2026-12-02.', 'README.md', () => true)).toBeNull();
    expect(parseArchiveEntryFile('---\ntitle: x\n---\nText', 'a.md', () => true)).toBeNull();
    expect(parseArchiveEntryFile('---\ndate: 2024-02-31x\n---\nText', 'a.md', () => true)).toBeNull();
    expect(parseArchiveEntryFile('---\ndate: 2024-03-05\n---\n\n', 'a.md', () => true)).toBeNull();
    expect(parseArchiveEntryFile('---\ndate: 2024-03-05\nText without an end', 'a.md', () => true)).toBeNull();
  });
});

describe('archiveFilePosition', () => {
  it('reads back the position archiveFileReference writes, and nothing else', () => {
    expect(archiveFilePosition(archiveFileReference(12))).toBe(12);
    expect(archiveFilePosition('photo.jpg')).toBeNull();
    expect(archiveFilePosition(null)).toBeNull();
  });
});

describe('parseFrontMatter', () => {
  it('keeps the text after the front matter and skips lines that are not fields', () => {
    expect(parseFrontMatter('---\ndate: 2024-01-01\n# comment\nempty:\n---\nText')).toEqual({
      fields: new Map<string, unknown>([['date', '2024-01-01'], ['empty', []]]),
      body: 'Text',
    });
    expect(parseFrontMatter('No front matter')).toBeNull();
    expect(parseFrontMatter('---\nlist: []\n---\n')?.fields.get('list')).toEqual([]);
  });
});
