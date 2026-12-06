import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'stats-overview',
  category: 'stats-and-moods',
  title: 'Your stats at a glance',
  summary: 'How much and when you write, your activity day by day, your tags and the links between them.',
  route: '/stats',
  related: ['writing-goals', 'moods', 'records-and-habits', 'diaries', 'shared-diaries', 'ai-readings'],
  sections: [
    {
      heading: 'Open your stats',
      steps: [
        'Open **Insights** › **Stats**.',
        'Pick a diary in the tabs at the top, or **All Diaries**. Everything on the page follows your choice.',
      ],
      paragraphs: [
        'The numbers at the top count your entries, tags, years of writing and words. Below them come your writing goal and **Journal Activity by Day**: a year of small squares, one per day, darker on days with more entries.',
      ],
      screenshot: {
        id: 'stats-overview',
        alt: 'The top of the Stats page: the total entries, unique tags, years active and averages, the writing goal of 3 entries a week, and a year of activity squares with a check under each week that met the goal.',
        caption: 'The summary, the goal and a year of writing, day by day.',
      },
    },
    {
      heading: 'Read the activity map',
      steps: [
        'Point at a day, or move to it with the arrow keys, to see its date, its entries and its words.',
        'Click a day, or press `Enter`, to open it in your journal.',
      ],
      paragraphs: [
        'On a touch screen, a first tap shows the day and a second opens it.',
      ],
    },
    {
      heading: 'Further down',
      steps: [
        '**Entries per Year** and **Entries per Month**. **Show as table** turns any chart into a table.',
        '**When you write**, then **Top Tags** and **Top Tags by Year**.',
        '**Recorded moods** and **Tags and moods**, from the moods you choose.',
        '**Personal records**, **Connections** between your entries and tags, and **Words you use most**.',
        'Last, the AI readings: **Tone and Mood**, **Subjects Discussed** and **Writing Tendencies**.',
      ],
    },
  ],
  tips: [
    'Pick a diary shared with you to count it whole: every member’s entries you can read, and how many each wrote. Your streak, goals and personal records stay your own.',
    'Weeks start on your first day of the week and days go by your own clock, both set in **Profile** › **Time and calendar**.',
  ],
  limits: [
    'Entries in the recycle bin are never counted.',
    'The AI readings only show while AI is on. Everything else needs no AI.',
    'With quiet mode on, the counts are hidden.',
  ],
};

export default article;
