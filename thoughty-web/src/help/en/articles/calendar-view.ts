import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'calendar-view',
  category: 'search-and-filters',
  title: 'See your journal as a calendar',
  summary: 'Switch the journal to a month grid, move between months and open a day or an entry.',
  route: '/journal',
  related: ['filters', 'read-like-a-book', 'saved-searches'],
  sections: [
    {
      heading: 'Switch to the calendar',
      steps: [
        'In **Journaling** › **Journal**, press **Calendar** above your entries. **List** takes you back.',
        'Each day names up to three entries, with their time and a mood emoji when they have one, and counts the others (`+2`).',
        'Move with the arrows, the year menu, or **Today**.',
      ],
      screenshot: {
        id: 'journal-calendar',
        alt: 'The May 2026 calendar, weeks starting on Monday, with an entry title on several days, a lock on the 11th for a sealed time capsule and today, the 14th, marked in blue.',
        caption: 'A month of entries. Today is marked in blue.',
      },
    },
    {
      heading: 'Open a day or an entry',
      paragraphs: [
        'Click a day to see its entries in the list, with the other filters kept. Click an entry to open it in the list.',
        '**Read this month** opens the month’s entries in the reader, like a book.',
      ],
    },
  ],
  tips: [
    'The calendar follows the diary and every filter, so a tag or a mood shows you the days it appears.',
    'With the keyboard, the arrow keys move between days, `Page Up` and `Page Down` change the month, and `Enter` shows the day.',
    'The address keeps the month, so you can bookmark it.',
  ],
  limits: [
    'On a phone, days show dots instead of titles.',
    'Entries in the recycle bin never appear. A sealed time capsule shows only as a lock.',
    'The entries other members write in a diary shared with you appear too, but never their locked entries or sealed time capsules.',
  ],
};

export default article;
