import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-day-one',
  category: 'import-and-export',
  title: 'Move from Day One or Journey',
  summary: 'Import a Day One or Journey export with its titles, tags, places, photos, recordings and videos.',
  route: '/import-export?section=import',
  related: ['import-daily-notes', 'import-google-keep', 'import-files', 'diaries', 'import-problems'],
  sections: [
    {
      heading: 'Import the export',
      steps: [
        'In Day One, export your journals as JSON (a `.zip`). In Journey, export a ZIP.',
        'In Thoughty, open **Data** › **Import/Export** and press **Import**.',
        'Under **From another app**, keep **Day One or Journey** and press **Choose an export**.',
        'Check what was found: the entries, journals, photos and recordings, and the dates they cover.',
        'Under **Where should the entries go?**, choose one diary for everything, or a diary for each journal.',
        'Press **Start the import**, and keep the page open until it says **Import finished**.',
      ],
      screenshot: {
        id: 'app-import-preview',
        alt: 'The From another app panel after reading a Day One export: 2 entries, 2 journals and 1 photo, written from April 2, 2019 to July 14, 2023, the choice between everything in Personal and a diary for each journal, and the Start the import button.',
        caption: 'The export is read in your browser first; nothing is sent until you start.',
      },
    },
    {
      heading: 'What comes across',
      paragraphs: [
        'Each entry keeps its date and time, title, tags, favorite star and place, and Journey’s mood. Photos, recordings and videos are attached to their entry, and a Day One photo placed in the text stays where it was.',
        'Imported entries are private. Importing the same export again later skips what is already there, so a stopped import continues where it stopped.',
      ],
    },
  ],
  tips: [
    '**Stop** interrupts the import. Choose the same export again to continue.',
  ],
  limits: [
    'Photos over 5 MB are scaled down. A video over 50 MB is not imported; the summary lists it with the reason.',
    'The export is read in your browser: only the entries and their files are sent to Thoughty.',
  ],
};

export default article;
