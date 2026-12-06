import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-dashboards',
  category: 'stats-and-moods',
  title: 'See your life at a glance: dashboards and area scores',
  summary: 'Score each area of your life and your life as a whole month by month, compare any two periods on the wheel of life, gather charts, scores, goals, habits and your journal’s writing and moods on dashboards, and read a metric’s median, quarters, moving average and records.',
  route: '/life',
  related: ['life-tracking', 'life-goals', 'stats-overview', 'quiet-mode'],
  sections: [
    {
      heading: 'See your area scores and your life score',
      steps: [
        'Open **Insights** › **Life tracking**, press **Dashboards**, then **Area scores**.',
        'Under **Periods**, choose **Months**, **Quarters** or **Years**; for months, choose the **Year**.',
        'Under **Chart**, choose **Lines**, **Bars** or **Heatmap**. **Show as table** gives the same scores as numbers.',
      ],
      paragraphs: [
        'Each value is placed on its metric’s scale, from 0 at its worst end to 10 at its best, the way the metric says is better. An area’s score is the average of its metrics’ scores in the period, and your life score the average of the areas’ scores.',
        'Only metrics on a scale where one way is better have a score: ratings, yes or no, how often, trends, and numbers or durations with a lowest and a highest value. A month counts the metrics tracked each day, week or month; a year counts every metric, yearly ones included.',
      ],
    },
    {
      heading: 'Choose how much each area and metric counts',
      steps: [
        'On **Life tracking**, press **Edit** on an area and choose its **Weight in the life score**.',
        'In an area, press **Edit** on a metric and choose its **Weight in the area’s score**.',
        'Press **Save**.',
      ],
      paragraphs: [
        'Every area and metric counts once until you say otherwise. Choose up to 10 times as much, or **Left out** to keep one out of the scores; its values stay where they are.',
      ],
    },
    {
      heading: 'Compare periods on the wheel of life',
      steps: [
        'On **Area scores**, under **Wheel of life**, choose the **Periods** and the **Period** to show.',
        'Under **Compare with**, choose another period, such as last year, or **Nothing**.',
      ],
      paragraphs: [
        'Each spoke is an area, from 0 at the centre to 10 at the rim. The period compared is dashed. **Show as table** lists each area’s scores and how much each changed.',
      ],
      screenshot: {
        id: 'life-scores-wheel',
        alt: 'The wheel of life with four areas: this year’s scores in a solid ring and last year’s dashed, Work and Health higher than last year.',
        caption: 'This year on the wheel of life, compared with last year.',
      },
    },
    {
      heading: 'Build a dashboard',
      steps: [
        'On **Dashboards**, press **Start with an overview** for your scores, the wheel of life, your goals, your habits and your journal’s writing and moods, or **Start from an empty one** and give it a name.',
        'Press **Arrange**, then **Add a widget**.',
        'Under **What it shows**, choose a metric’s chart or latest value (your net worth, say), the scores, the wheel, a log’s latest items, your goals, your habits, your latest life events, or your writing activity or moods. Choose the **Metric** or the **Log**, the **Chart** and the **Periods** when it asks.',
        'Press **Add a widget**, then **Done arranging**.',
      ],
      paragraphs: [
        'Add several dashboards (an Overview, Health, Money) with **Add a dashboard**; they show as tabs. While arranging, drag a widget to its place, or move it with the arrow keys on its handle; **Rename** and **Delete this dashboard** are there too.',
      ],
      screenshot: {
        id: 'life-dashboard-overview',
        alt: 'A dashboard with the life and area scores month by month and the wheel of life, a net worth with its change in a year, and the latest books read.',
        caption: 'A dashboard of scores, a net worth and a log.',
      },
    },
    {
      heading: 'Read a metric’s statistics',
      steps: [
        'Open an area. Under **Scores of**, choose a metric.',
        'Beside its average you find its **Median**, its **Standard deviation** and its **Latest record**: where its latest month, quarter or year stands among all of them.',
        'Under **Moving average**, choose how many periods to average for a smoother line on its chart. Its scores quarter by quarter are under the year’s.',
      ],
      paragraphs: [
        'Your metrics whose latest period is among their three best also show in **Stats**, under **Life records**, beside the journal’s personal records.',
      ],
    },
  ],
  tips: [
    'The scores follow each value as you save it, formulas included.',
    'A heatmap writes each score in its cell, so it reads without colour too.',
  ],
  limits: [
    'You can keep 10 dashboards of 20 widgets each. A widget goes with the metric or log it shows.',
    'Weeks start on your first day of the week, and the current month is your month in your time zone (**Profile** › **Time and calendar**).',
    'Quiet mode leaves out your writing activity, the streaks, the goals’ numbers and the records. The privacy blur hides every score and value.',
  ],
};

export default article;
