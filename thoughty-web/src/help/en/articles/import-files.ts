import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-files',
  category: 'import-and-export',
  title: 'Import entries from a file',
  summary: 'Bring in entries from a text, JSON or Markdown file, and see the duplicates before anything is saved.',
  route: '/import-export?section=import',
  related: ['export-entries', 'import-day-one', 'import-daily-notes', 'cloud-sync', 'import-problems', 'shared-diaries', 'also-in-other-diaries'],
  sections: [
    {
      heading: 'Import a file',
      steps: [
        'In the journal, pick the diary the entries should go into.',
        'Open **Data** › **Import/Export** and press **Import**.',
        'Press **Choose File** and pick a `.txt`, `.json` or `.md` file. Its format is recognized on its own.',
        'Read the **Preview Summary**: the entries found, and the duplicates of entries you already have. Keep **Skip duplicate entries** ticked to leave those out.',
        'Press **Import Entries**.',
      ],
      screenshot: {
        id: 'import-preview',
        alt: 'The Import section for the Personal diary with its Choose File button, and a Preview Summary of 6 entries found and 2 duplicates found, Skip duplicate entries ticked and the Import Entries button.',
        caption: 'Nothing is saved until you press Import Entries.',
      },
    },
    {
      heading: 'Match the layout of a text file',
      paragraphs: [
        'A text file needs to say where each entry starts, its date and its tags. Under **Format Settings**, set the **Date Format**, the separators, the tag brackets and where **Entry titles** go to match your file, then press **Save Format Settings**. A Text export uses the same layout, so a file exported from Thoughty imports as it is.',
      ],
    },
  ],
  tips: [
    'You can import into a diary shared with you: the entries you import are yours, and start private.',
    'A JSON export from Thoughty brings entries back with their dates, tags and format.',
    'A Thoughty export brings an entry back into the other diaries it was shown in, making any diary you lack; the summary says how many.',
  ],
  limits: [
    'A file can be up to 5 MB.',
    'A file brings text only: an imported entry that placed a picture keeps the picture’s description.',
    'If the file is refused, the page says why and keeps the preview, so you can try again.',
  ],
};

export default article;
