import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'book-sources',
  category: 'books-and-memoir',
  title: 'Make a book from chosen entries, a person or a search',
  summary: 'Build a book from the entries you pick, everything you wrote about someone, or a saved search.',
  route: '/journal',
  related: ['make-a-book', 'saved-searches', 'entries-about-someone', 'book-versions'],
  sections: [
    {
      heading: 'From entries you pick',
      steps: [
        'In the journal, press **Select** above the list and tick the entries.',
        'Press **Make a book** in the bar that appears. The book converter opens with them.',
        'Remove what does not belong, or **Clear all**. To add more, pick them in the journal and press **Make a book** again.',
      ],
    },
    {
      heading: 'From a saved search',
      steps: [
        'Save a search in the journal first, with its filters and diary.',
        'In the book converter, set **Entries from** to **A saved search** and pick it.',
      ],
      paragraphs: [
        'The book takes what the search finds when it is made, so a later version adds what you have written since.',
      ],
    },
    {
      heading: 'About someone you mention',
      steps: [
        'In the journal, click a mention to open the person view.',
        'Press **Make a book**.',
      ],
      paragraphs: [
        'The book gathers every entry that mentions them, in all your diaries, through a saved search named after them. It opens with their name as the title, chapters by year and a dedication to them, all of which you can change.',
      ],
    },
  ],
  tips: [
    'On the Memoir page, **Turn my memoir into a book** opens the converter on your memoir diary, with a chapter per life chapter.',
  ],
  limits: [
    'A book can hold up to 500 picked entries.',
    'A saved meaning search cannot make a book, since its matches change from one run to the next.',
    'Deleting a saved search also deletes the book versions saved from it.',
  ],
};

export default article;
