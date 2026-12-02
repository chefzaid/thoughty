import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-problems',
  category: 'troubleshooting',
  title: 'An import failed or found duplicates',
  summary: 'What an import’s message means, how to continue one that stopped, and how duplicates are found and left out.',
  route: '/import-export?section=import',
  related: ['import-files', 'import-day-one', 'import-daily-notes', 'import-google-keep', 'find-duplicates'],
  sections: [
    {
      heading: 'A file is refused',
      paragraphs: [
        '“This file is larger than the import limit.” A text, JSON or Markdown file can be up to 5 MB: split it. “This file has more entries than one import allows. Split it and try again.” One import takes up to 10,000 entries. “The file to import is empty.” Check that you picked the right file.',
        'A CSV file: “This CSV file is not a Thoughty export: its first line is not the header Thoughty writes. Only Thoughty’s own CSV export can be imported.” Other CSV files are not read. “This CSV file is damaged: a quoted field never ends. Export it again from Thoughty.”',
        'A Markdown archive (.zip): “This file is not a ZIP archive Thoughty can read: it may be damaged, encrypted or compressed another way.” “This ZIP file holds no Thoughty entry. Choose the Markdown archive (ZIP) Thoughty exported.” “This ZIP file holds a path that leads outside its folder, so it was not opened.” “This ZIP file holds too many files or unpacks to too much for one import. Export one diary at a time.” An archive can be up to 50 MB, 30,000 files and 512 MB once unpacked.',
        'The preview stays when a file is refused, so you can try again. A text file whose entries are not found may need other **Format Settings**.',
      ],
    },
    {
      heading: 'An import from another app stopped',
      paragraphs: [
        '“The export could not be read. Try exporting it again.” The archive is damaged or is not the app’s export. “The import stopped”, with the reason: choose the same export again, and it continues where it stopped, without bringing in twice what is already there. “These entries are already being imported.” Another tab is importing them: wait for it to finish.',
        'Files that could not be attached are listed with why: over the size limit (50 MB for a video, 5 MB otherwise), or a format this browser cannot read.',
      ],
    },
    {
      heading: 'Duplicates',
      paragraphs: [
        'Before a file is imported, its **Preview Summary** counts the duplicates: entries you already have in that diary on the same date with the same text. Keep **Skip duplicate entries** ticked to leave them out. An import from another app skips what it already brought in, and counts it as **Already imported**.',
        'For entries that are alike without being the same, **Find duplicates** in the journal’s tools compares them with AI and lets you review each pair before deleting one.',
      ],
    },
  ],
  limits: [
    'A file brings text only: pictures and files come with the imports from other apps, and with Thoughty’s Markdown archive (.zip).',
    'An archive of daily notes or Google Keep notes over 50,000 files or 200 MB is too large to import at once: split it.',
  ],
};

export default article;
