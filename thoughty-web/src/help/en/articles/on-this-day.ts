import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'on-this-day',
  category: 'highlights-and-memories',
  title: 'On this day, in Highlights and by email',
  summary: 'See what you wrote on this day in earlier years, and get it by email if you like.',
  route: '/journal',
  related: ['highlights', 'read-like-a-book', 'year-in-review', 'email-choices', 'unsubscribe'],
  sections: [
    {
      heading: 'In Highlights',
      paragraphs: [
        'Press **Highlights** in the journal. Under **On This Day**, the entries dated on today’s month and day in earlier years are grouped by how long ago you wrote them.',
        'The entries of the diaries shared with you count too, each showing who wrote it. The email holds only your own.',
        'With Life tracking on, **On this day in Life tracking** follows: the items of your logs that were happening on this day in earlier years, a trip by any of its days, and what you recorded that day for your daily ratings, numbers, durations, yes or no and choices, such as a mood of 4, each opening its area.',
      ],
      screenshot: {
        id: 'on-this-day',
        alt: 'The On This Day part of Highlights: an entry from one year ago about repotting a lemon tree, and the journal’s first page from two years ago.',
        caption: 'On this day, one and two years ago.',
      },
    },
    {
      heading: 'By email',
      steps: [
        'Open **Profile** and find **On this day by email**.',
        'Turn on **Email me “On this day”**.',
        'Choose the hour and the diary, or all of them. Each change is saved at once. The hour is in your time zone, set in **Profile** › **Time and calendar**.',
      ],
      paragraphs: [
        'On days with past entries, one email arrives at that hour, with each entry’s title, its first lines and a link to open it. Days without past entries send nothing.',
        'With Life tracking on, the email also lists what your logs held on this day in earlier years, and comes on a day with such items even without past entries.',
      ],
    },
  ],
  tips: [
    'The same part of **Profile** offers a **Monthly recap by email**, with a memory from the same month in an earlier year, and a **Year in review by email** on January 1.',
    'Each email has a link that turns it off in one click, without signing in.',
  ],
  limits: [
    'The emails are off until you turn them on, and need a verified email address.',
    'The email goes only to you and can include private entries, never more than their title and first 200 characters.',
    'Entries in the recycle bin and sealed time capsules are left out.',
  ],
};

export default article;
