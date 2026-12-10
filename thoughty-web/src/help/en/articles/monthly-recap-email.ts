import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'monthly-recap-email',
  category: 'notifications-and-emails',
  title: 'Get a monthly recap by email',
  summary: 'On the 1st of each month, an email about the month just ended, with a memory from an earlier year.',
  route: '/profile',
  related: ['email-choices', 'year-in-review', 'on-this-day', 'unsubscribe'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** and find **Monthly recap by email**.',
        'Turn on **Email me a monthly recap**.',
        'Choose the **Delivery time** and the **Diary**, or **All diaries**. The hour is in your time zone, set in **Profile** › **Time and calendar**.',
      ],
    },
    {
      heading: 'What it holds',
      paragraphs: [
        'How many entries, words and writing days the month had, your top three tags, the average of the moods you recorded, one memory from the same month in an earlier year (its title and at most its first 200 characters, with a link), and a link to your year in review.',
        'With Life tracking on, a section on your logs follows: each log’s items of the month, its first three titles and how many more.',
      ],
    },
  ],
  tips: [
    'In quiet mode, the recap tells your month in words rather than numbers.',
    'The **Year in review by email**, just below in your profile, does the same for the whole year on January 1.',
  ],
  limits: [
    'A month with no entries, no memory and no log items sends nothing.',
    'The memory can be a private entry, since the email goes only to your verified address. Entries in the recycle bin are left out, and no AI reads your entries.',
  ],
};

export default article;
