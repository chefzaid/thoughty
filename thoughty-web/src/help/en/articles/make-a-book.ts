import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'make-a-book',
  category: 'books-and-memoir',
  title: 'Turn your entries into a book',
  summary: 'Make a PDF, EPUB, HTML or Markdown book from a diary, with chapters, a cover, pages of your own and optional AI prose.',
  route: '/import-export?section=book',
  related: ['book-preview', 'book-versions', 'book-sources', 'life-eras', 'feature-turned-off', 'shared-diaries'],
  sections: [
    {
      heading: 'Start a book',
      steps: [
        'In the journal, pick the diary in the tabs, or **All Diaries**.',
        'Open **Data** › **Import/Export** and press **Book**.',
        'Under **Entries from**, keep the journal, or choose a saved search or entries you picked.',
        'Give it a **Title** and an **Author**, or leave them for the diary’s name and your username.',
      ],
      screenshot: {
        id: 'book-converter',
        alt: 'The top of the Book section: its description, Entries from set to This journal (Garden), the Title The garden year and an empty Author field.',
        caption: 'A book from the Garden diary, with its title.',
      },
    },
    {
      heading: 'Choose chapters and options',
      steps: [
        'Pick the **Book format**: PDF, EPUB, HTML or Markdown.',
        'Pick the **Chapter type**: **By tag**, **By year**, **By month**, **Life eras** or **One chapter**, and the **Chapter order**.',
        'For chapters by tag, choose where **Entries with several tags** go, and whether to **Add a chapter for untagged entries**.',
        'Tick the options you want: entry dates, places, a table of contents, image attachments.',
      ],
      screenshot: {
        id: 'book-options',
        alt: 'The book’s choices: Book format PDF, Chapter type By tag, Chapter order Alphabetical, Entries with several tags, AI weaving mode Strict to entries, the option boxes, and the Preview Chapters, Preview Book, Download Book and Save First Version buttons.',
        caption: 'Format, chapters and options, then the buttons that preview, download and save the book.',
      },
    },
    {
      heading: 'Let AI write the chapters, or not',
      paragraphs: [
        'With **Weave thoughts into flowing prose with AI**, each chapter’s entries become flowing first-person prose. In the **AI weaving mode**, **Strict to entries** adds nothing that is not in your entries; **Creative transitions** may add light transitions, but never invents events. **Add AI chapter introductions and summaries** adds a short opening and closing to each chapter.',
        'Without AI, each chapter lists its entries in date order, as you wrote them.',
      ],
    },
    {
      heading: 'Cover, pages and look',
      steps: [
        'Under **Cover**, pick a **Cover color theme** and, if you like, a cover picture (PNG or JPEG, up to 2 MB).',
        'Under **Interior**, pick **Standard**, **Elegant** or **Large print** for the type, margins and photos.',
        'Under **Book pages**, add a **Dedication** and an **Epigraph** if you like, and tick **End with an “About this book” page** for a last page with the dates, the number of entries and the day the book was made.',
        'Press **Download Book**, or **Upload Book** to send it to a connected cloud service.',
      ],
    },
  ],
  tips: [
    'The book of a shared diary you own holds every member’s entries you can read, each naming its writer, with no AI prose or introductions; a co-writer’s book of it holds their own entries.',
    'The book’s own words (chapter titles, dates, the table of contents) are written in your language.',
    'Pictures placed in an entry’s text stay where they are, with their description as a caption.',
  ],
  limits: [
    'Sealed time capsules and the recycle bin are never in a book. A journal book leaves archived entries out.',
    'Images are embedded up to 5 MB each and 25 MB per book. A video is shown by a still frame, never played.',
    'AI prose is not offered for entries of a diary whose **AI** keeps it out, nor when AI is off on your server.',
    'The server can turn the book converter off. The Book section then says so, and your saved versions are kept.',
  ],
};

export default article;
