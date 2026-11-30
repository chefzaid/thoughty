import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quiet-mode',
  category: 'stats-and-moods',
  title: 'Your writing streak, and quiet mode',
  summary: 'The card that counts your days in a row, and how to hide every number that measures how much you write.',
  route: '/profile',
  related: ['stats-overview', 'writing-goals', 'records-and-habits', 'the-bell'],
  sections: [
    {
      heading: 'The writing streak card',
      paragraphs: [
        'Above the composer, a small card counts the days in a row you wrote at least one entry, from two days on. Today still unwritten keeps the run going.',
        'After three days or more without an entry, it offers to **Pick up where you left off** instead, with your last entry: **Write now** puts you in the composer, **Reread it** opens that entry.',
      ],
      steps: [
        'Press **Hide until tomorrow** (the ×) to put it away for the day.',
        'To turn it off, open **Profile** › **Appearance**, turn off **Writing streak card**, and press **Save Changes**.',
      ],
    },
    {
      heading: 'Quiet mode',
      paragraphs: [
        'For days when numbers feel like pressure, quiet mode hides the counts that measure how much you write, and keeps everything else.',
      ],
      steps: [
        'Open **Profile** › **Appearance**.',
        'Turn on **Quiet mode**.',
        'Press **Save Changes**. It follows you to every device.',
      ],
    },
    {
      heading: 'What quiet mode hides',
      paragraphs: [
        'The days in a row, word counts and reading times, focus mode’s word count and goal, achievements, writing goals, the stats summary and activity map, entry counts by year and month, and the counts beside your tags, feelings, records and words.',
        'Your entries, the average mood and mood over time, the hours you write, your earliest and latest hours, and the AI readings stay.',
      ],
    },
  ],
  tips: [
    'The monthly recap and the year in review by email tell your month or year in words instead of numbers while quiet mode is on.',
  ],
  limits: [
    'Quiet mode changes what you see, not what is saved: turn it off and every number is back.',
  ],
};

export default article;
