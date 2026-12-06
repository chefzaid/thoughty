import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-goals',
  category: 'stats-and-moods',
  title: 'Set goals and keep habits in Life tracking',
  summary: 'Give a metric a target, set goals on any metric or log, such as an average Happiness of 4 this year or 20 books, check off your daily or weekly habits, and compare your typical week with what happened.',
  route: '/life',
  related: ['life-tracking', 'writing-goals', 'quiet-mode'],
  sections: [
    {
      heading: 'Give a metric a target',
      steps: [
        'Open **Insights** › **Life tracking**, then an area, and press **Edit** on a metric.',
        'Under **Goals and habits**, type its **Target**: at least this when higher is better, at most this when lower is better.',
        'Press **Save**. The metric’s scores then say how many of its periods met the target.',
      ],
      paragraphs: [
        'A rating’s target is one of its values. Yes or no, choices, texts and metrics where neither way is better have no target.',
      ],
    },
    {
      heading: 'Set a goal',
      steps: [
        'On **Life tracking**, press **Goals and habits**, then **Set a goal**.',
        'Under **What it measures**, choose a metric or a log of any area.',
        'Choose the **Measure**: the **Average** or the **Total** of a metric’s values, the **Periods meeting its target** (or **Periods with yes**), or a log’s **Items done**, or the total or average of one of its number fields.',
        'Choose the **Aim**, **At least** or **At most**, type the **Target**, and choose the span under **Over**: **Each week**, **Each month**, **Each quarter**, **Each year** or **Between two days**.',
        'Press **Set a goal**.',
      ],
      paragraphs: [
        'Each goal shows how far along it is and where it stands. When it is behind, it says gently how much by now would keep it on track; a limit passed waits for the next span. Nothing is lost when a goal is not reached.',
        'A book counts once it is done, on its last day or, without one, on its day.',
      ],
      screenshot: {
        id: 'life-goals-progress',
        alt: 'Two goals: an average Happiness of at least 4 this year, on track at 4.25, and Read more, 6 of 20 books this year, with a word that about 7 by now would keep it on track.',
        caption: 'Goals with their progress and a word on the pace.',
      },
    },
    {
      heading: 'Check off your habits',
      steps: [
        'Make a daily or weekly yes or no metric a habit: tick **A habit** in its settings.',
        'On **Goals and habits**, press **Done today** (or **Done this week**) when you have done it. Press it again to take the check back.',
      ],
      paragraphs: [
        'Each habit shows its last seven days or weeks and, while it runs, how many in a row you checked off. Today stays open until it ends, and a day that does not apply is passed over. A streak that ended is never counted.',
      ],
    },
    {
      heading: 'Plan your typical week',
      steps: [
        'In a metric’s settings, tick the days under **Planned in your typical week on**: a daily yes or no on those days, or a number of days counted each week, month or year, such as lifting days on Monday, Wednesday and Friday.',
        'Open **Goals and habits**. **Week program** lists what each day of your week plans, this week’s days beside what happened, and the last months of each count of days, planned beside done.',
      ],
      screenshot: {
        id: 'life-goals-habits',
        alt: 'A Stretched habit checked off today, 5 days in a row, its last seven days marked, and the week program: lifting days on Monday, Wednesday and Friday and runs on Tuesday and Saturday.',
        caption: 'A habit with its streak, and the week program.',
      },
    },
  ],
  tips: [
    'Your goals also show in **Stats**, under **Life goals**, beside the writing goal.',
    'The full example and Workout basics templates plan a workout program: lifting days on Monday, Wednesday and Friday, and cardio on Tuesday and Thursday.',
  ],
  limits: [
    'You can keep 50 goals. A goal goes with the metric, log or field it measures.',
    'Weeks start on your first day of the week, and today is your day in your time zone (**Profile** › **Time and calendar**).',
    'Quiet mode hides the progress numbers and the streaks, and keeps the goals, their words and the check-offs.',
  ],
};

export default article;
