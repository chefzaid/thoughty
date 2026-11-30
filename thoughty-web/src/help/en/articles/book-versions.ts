import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-versions',
  category: 'books-and-memoir',
  title: 'Keep versions of a book and share one',
  summary: 'Save a book as it is today, add new versions as you write, and share one privately with a link.',
  route: '/import-export?section=book',
  related: ['make-a-book', 'book-sources', 'book-preview'],
  sections: [
    {
      heading: 'Save versions',
      steps: [
        'Set up the book, then press **Save First Version**.',
        'Later, with the same diary or saved search, press **Create New Version**. It takes the entries as they are now.',
      ],
      paragraphs: [
        'The **Version History** lists each version with its format, date, chapters and entries, what it adds to the one before, and where its entries came from.',
      ],
      screenshot: {
        id: 'book-versions',
        alt: 'The Version History with Version 2 of The garden year, adding 1 new entry and a new chapter called harvest, and Version 1 below it, each with a lock button and a download button.',
        caption: 'Two versions of the same book, the newest first.',
      },
    },
    {
      heading: 'Download or share a version',
      steps: [
        'Press the download button of a version to get its file again, exactly as it was made.',
        'Press the lock to share it privately: you get a link that lets someone download that version without an account, until it expires, runs out of views or you revoke it.',
      ],
    },
  ],
  tips: [
    'For a book of picked entries, **Use these entries** on a version loads its entries back into the converter, ready for the next version.',
  ],
  limits: [
    'Each diary, all diaries and each saved search keep their own history. Deleting the diary or the saved search deletes its versions too.',
    'Deleting a version ends its share links.',
  ],
};

export default article;
