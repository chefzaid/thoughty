import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'records-and-habits',
  category: 'stats-and-moods',
  title: 'When you write, your records and your words',
  summary: 'The hours and days you write most, your longest entry and streak, and the words you use most this month.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'search-entries'],
  sections: [
    {
      heading: 'When you write',
      paragraphs: [
        'In **Insights** › **Stats**, **When you write** shows the hours of the day and the days of the week you write most, with a sentence that names them. An entry counts at its time of day, or when you saved it if it has none.',
      ],
    },
    {
      heading: 'Personal records',
      paragraphs: [
        '**Personal records** gathers the landmarks of your journal: your **Longest entry**, your **Busiest day**, your **Longest streak** of days in a row, your **Earliest hour** and **Latest hour**, and **Where it all began**, your first entry. Click any of them to open the entry or the day.',
      ],
      screenshot: {
        id: 'stats-records',
        alt: 'The Personal records card with six tiles: longest entry, busiest day, longest streak of days in a row, earliest and latest hour, and where it all began, each with a link to its entry or day.',
        caption: 'Each record links back to the entry or day that set it.',
      },
    },
    {
      heading: 'Words you use most',
      paragraphs: [
        '**Words you use most** ranks the ten words you used most this month, leaving out common English, French and Spanish words. Click a word to search your journal for it.',
      ],
    },
  ],
  tips: [
    'All three follow the diary you pick at the top of Stats.',
  ],
  limits: [
    'Imported entries without a time of day are left out of **When you write**, since they were saved when you imported them. A note says how many.',
    'Quiet mode keeps the hours and your first entry, and hides the counts.',
  ],
};

export default article;
