import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-like-a-book',
  category: 'highlights-and-memories',
  title: 'Read like a book, or pick an entry at random',
  summary: 'Reread your entries one page at a time, from the oldest, or let Thoughty pick one for you.',
  route: '/journal',
  related: ['filters', 'calendar-view', 'highlights', 'on-this-day', 'print-entries'],
  sections: [
    {
      heading: 'Read like a book',
      steps: [
        'In the journal, set the filters you like: a tag, a month, a life era, or none for everything.',
        'Press **Read** in the journal’s tools. The reader opens on the oldest of the entries the journal shows.',
        'Turn the pages with **Previous** and **Next**, or the left and right arrow keys.',
        'Press **Close** or `Esc` to go back to the journal.',
      ],
      screenshot: {
        id: 'entry-reader',
        alt: 'The reader showing one entry, Letter to my future self, with its date and time, its title and its text in a large book font, and the Previous and Next buttons below.',
        caption: 'The reader shows the day, the title and the text, nothing else.',
      },
    },
    {
      heading: 'Pick an entry at random',
      paragraphs: [
        '**Random entry** picks one of the entries the journal shows and opens the list around it, with that entry highlighted. Your filters stay as they were. The button then reads **Another one**.',
      ],
    },
  ],
  tips: [
    'In the calendar, **Read this month** reads the month shown.',
    'The address keeps the entry you are reading, so a bookmark brings you back to the same page.',
    'Printing while you read prints the entry you are reading.',
    'In a shared diary, or in **All Diaries**, the reader and **Random entry** include the other members’ entries, and the reader shows who wrote each.',
  ],
  limits: [
    'The reader has no edit buttons, tags or counts: it is only for reading.',
    'Sealed time capsules are never read or picked.',
  ],
};

export default article;
