import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-daily-notes',
  category: 'import-and-export',
  title: 'Import Obsidian or Logseq daily notes',
  summary: 'Turn a folder of daily notes into dated entries, with their tags, links to other days and pictures.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-google-keep', 'export-entries', 'markdown'],
  sections: [
    {
      heading: 'Import your notes',
      steps: [
        'Zip your daily notes: the daily notes folder of an Obsidian vault, or the `journals` folder of a Logseq graph. The whole vault or graph works too.',
        'In the journal, pick the diary the notes should go into, then open **Data** › **Import/Export** and press **Import**.',
        'Under **From another app**, choose **Daily notes (Obsidian, Logseq)** and press **Choose an export**.',
        'Check how many notes were found and how many are left out, then press **Start the import**.',
      ],
    },
    {
      heading: 'How notes become entries',
      paragraphs: [
        'Each note named by its day, such as `2024-03-14.md` or `2024_03_14.md`, becomes one private Markdown entry on that day. Its tags come from its front matter, Logseq’s `tags::` and the `#tags` in its text.',
        'A link to another day, such as `[[2024-03-13]]`, becomes a link to that day’s entry. Other links keep their text. Pictures the note shows stay where they are; recordings, videos and PDFs are attached.',
      ],
    },
  ],
  tips: [
    'Hidden folders such as `.obsidian` and `.trash` are ignored.',
    'Importing the same ZIP again skips the notes already imported.',
  ],
  limits: [
    'Notes not named by a real day, empty notes and notes over 5 MB are left out and counted.',
    'An archive over 50,000 files or 200 MB of notes is too large: zip the daily notes folder on its own, or split it.',
  ],
};

export default article;
