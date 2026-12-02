import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'export-entries',
  category: 'import-and-export',
  title: 'Export your entries',
  summary: 'Download a diary or your whole journal as text, JSON, Markdown, CSV, a document, or a folder with your files.',
  route: '/import-export?section=export',
  related: ['import-files', 'download-your-data', 'cloud-sync', 'make-a-book', 'shared-diaries'],
  sections: [
    {
      heading: 'Download an export',
      steps: [
        'In the journal, pick the diary in the tabs, or **All Diaries** for everything.',
        'Open **Data** › **Import/Export**. The **Export** section names the diary it will export.',
        'Choose the **Format**.',
        'Tick **Include visibility** to keep whether each entry is public or private, and, for JSON, **Include places** to keep the places of your entries.',
        'Press **Download**.',
      ],
      screenshot: {
        id: 'export-section',
        alt: 'The Export section for the Personal diary, with the Format set to JSON, the Include visibility and Include places boxes, and the Download button.',
        caption: 'An export of one diary, as JSON.',
      },
    },
    {
      heading: 'Which format to choose',
      paragraphs: [
        'Text, JSON, Markdown and CSV hold your entries as text, to keep or to import elsewhere; Thoughty imports each of them again. A picture placed in an entry stays a reference to the file, not the picture itself. CSV keeps the most of them: with its favourite and archived columns, it brings every entry back as it was, apart from its files and place.',
        'PDF, EPUB and HTML make a document to read, grouped by month, with the pictures your entries place in their text.',
        '**Markdown folder with attachments (.zip)** makes one Markdown file per entry, in a folder per diary and year, with your files beside them. It opens as it is in editors such as Obsidian, and Thoughty imports it back whole, files included.',
      ],
    },
  ],
  tips: [
    'The export of a shared diary you own holds every member’s entries you can read, each saying who wrote it; a co-writer’s export of it, and cloud sync, hold their own entries.',
    'Each file is named after the diary and dated by your own day.',
    'The text layout of a Text export follows the **Format Settings** further down the page, which imports use too.',
  ],
  limits: [
    'Only JSON carries places, and only when you tick **Include places**.',
    'A Markdown folder holds videos until they reach 2 GB in all. Its README lists the ones left out, to download from the app.',
    'Documents (PDF, EPUB, HTML) embed pictures up to 5 MB each and 25 MB in all, show a video by a still frame and leave other files out.',
  ],
};

export default article;
