import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-notes',
  category: 'import-and-export',
  title: 'Keep notes on a book you read',
  summary: 'Read a PDF or EPUB book in Thoughty, note the passages that speak to you, and save them as entries.',
  route: '/import-export?section=import',
  related: ['import-files', 'make-a-book', 'markdown'],
  sections: [
    {
      heading: 'Read and take notes',
      steps: [
        'In the journal, pick the diary the notes should go into, then open **Data** › **Import/Export** and press **Import**.',
        'Under **Reading notes**, press **Open a book (PDF or EPUB)**.',
        'Read page by page, or chapter by chapter for an EPUB, with **Previous page**, **Next page** and **Go to**.',
        'Select a passage and press **Add a note on the selected passage**. Write your note and press **Keep the note**.',
      ],
    },
    {
      heading: 'Save the notes to your journal',
      paragraphs: [
        'Your notes are listed beside the book, in its order. Press the save button under them: each note becomes a private Markdown entry, titled after the book, on the day you took it, with the passage as a quote, your note, and the page or chapter.',
        'Notes not saved yet stay in this browser, under **Notes not saved to your journal yet**, until you save or discard them. They come back when you open the same book again.',
      ],
    },
  ],
  tips: [
    'You can leave the passage empty for a note on the whole page.',
  ],
  limits: [
    'The book is read on your device and never sent to Thoughty; only the notes you save are.',
    'A book can be up to 100 MB. Books protected against copying (DRM), protected by a password or made of scanned pictures cannot be read.',
    'Notes not saved are removed from this browser when you sign out.',
  ],
};

export default article;
