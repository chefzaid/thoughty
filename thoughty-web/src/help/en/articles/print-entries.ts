import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'print-entries',
  category: 'books-and-memoir',
  title: 'Print an entry or a day',
  summary: 'Print one entry or a whole day on clean white pages, or save them as a PDF.',
  route: '/journal',
  related: ['make-a-book', 'read-like-a-book', 'year-in-review'],
  sections: [
    {
      heading: 'Print',
      steps: [
        'On an entry, open **More actions** and choose **Print**. For a whole day, press the printer beside the day’s date in the list (**Print this day**).',
        'Under **Also print**, keep or untick **Mood and feelings** and **Tags**.',
        'Press **Print**. Your browser’s print dialog opens, where you can also save a PDF.',
      ],
      screenshot: {
        id: 'print-dialog',
        alt: 'The Print this entry dialog for A slow start, with Mood and feelings and Tags ticked under Also print, and the Cancel and Print buttons.',
        caption: 'Choose what prints with the entry.',
      },
    },
  ],
  tips: [
    'The pages show the date, title, text and pictures in your entry font, black on white whatever your theme. Other files print as a line with their name.',
  ],
  limits: [
    'Sealed time capsules are never printed.',
    'Printing happens in your browser; nothing is sent to Thoughty but the request for the pictures.',
  ],
};

export default article;
