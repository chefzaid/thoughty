import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-preview',
  category: 'books-and-memoir',
  title: 'Preview a book before you download it',
  summary: 'See the chapters in a moment, or turn the pages of the book exactly as it will print.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-versions', 'print-entries'],
  sections: [
    {
      heading: 'Check the chapters',
      paragraphs: [
        '**Preview Chapters** shows the **Book Outline**: how many chapters and entries the book holds, and each chapter with its entries. It uses no AI, so you can try other chapter choices freely.',
      ],
    },
    {
      heading: 'Turn the pages',
      steps: [
        'Press **Preview Book**. The book is made with your settings and opens page by page.',
        'Turn pages with **Previous page** and **Next page**, or jump to the title page, a chapter or the table of contents from **Go to**.',
        'Zoom in and out, or **Fit page**.',
        '**Download PDF** saves the book as shown. **Close** takes you back to your settings.',
      ],
      screenshot: {
        id: 'book-preview',
        alt: 'The Book preview dialog on page 3, the first chapter, with the page buttons, the Go to list, the zoom buttons, Download PDF and Close.',
        caption: 'The preview shows the PDF exactly as it downloads.',
      },
    },
  ],
  tips: [
    'From the keyboard: the arrow keys or Page Up and Page Down turn pages, Home and End go to the first and last page, `+` and `-` zoom, and `0` fits the page.',
  ],
  limits: [
    'The preview always shows the PDF edition, whatever format you chose.',
    'With AI prose on, the preview writes the book with AI and uses AI tokens. Downloading the same book afterwards reuses it instead of writing it again.',
  ],
};

export default article;
