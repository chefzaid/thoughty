import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moods',
  category: 'stats-and-moods',
  title: 'Record your moods and see them over time',
  summary: 'Give entries a mood and feelings, then see your mood month by month and the tags that go with good and low days.',
  route: '/stats',
  related: ['composer', 'stats-overview', 'filters', 'comfort-reads'],
  sections: [
    {
      heading: 'Record a mood',
      steps: [
        'In the composer, pick a mood under **Mood (optional)**, from **Very low** to **Very good**.',
        'If you like, name a few feelings under **Feelings (optional)**: pick them from the list or type your own.',
        'Save the entry. You can change its mood later in the editor.',
      ],
    },
    {
      heading: 'See your moods',
      paragraphs: [
        'Open **Insights** › **Stats** and scroll to **Recorded moods**. It shows your **Average mood**, how many **Entries with a mood** you have, your **Mood over time** month by month, your **Mood by weekday** and the **Most frequent feelings**.',
        'Below it, **Tags and moods** lists the tags on most of your good days and on most of your low ones. Click a tag to see its entries.',
      ],
      screenshot: {
        id: 'stats-moods',
        alt: 'The Recorded moods card: an average mood of Good, a line of the average mood for each month over a year, the average for each weekday and the feelings named most often.',
        caption: 'A year of moods, from what you chose on each entry.',
      },
    },
  ],
  tips: [
    'In the journal, **Filter by mood** shows only the entries with a given mood, such as **Low or very low**.',
    'The year in review draws your year’s mood from the moods you recorded.',
  ],
  limits: [
    'Moods come only from what you choose. No AI reads them, and entries without a mood are left out.',
    'A tag on a single entry is left out of **Tags and moods**, as one entry says little.',
  ],
};

export default article;
