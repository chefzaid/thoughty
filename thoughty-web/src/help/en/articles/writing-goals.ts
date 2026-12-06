import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-goals',
  category: 'stats-and-moods',
  title: 'Set a writing goal',
  summary: 'Give a diary a goal of entries a week or words a day, and follow your progress and streaks in Stats.',
  route: '/diaries',
  related: ['stats-overview', 'diaries', 'quiet-mode'],
  sections: [
    {
      heading: 'Set the goal',
      steps: [
        'Open **Data** › **Manage Diaries**, and press **Edit** on a diary (or set it while you create one).',
        'Under **Writing goal**, choose **Entries per week** or **Words per day**.',
        'Type the number beside it: from 1 to 50 entries a week, or from 10 to 10,000 words a day.',
        'Press **Save**. The diary list now names its goal.',
      ],
    },
    {
      heading: 'Follow it',
      paragraphs: [
        'Open **Insights** › **Stats** on that diary. **Writing goal** shows this week’s or today’s progress, whether the goal is met, your current streak of weeks or days that met it, and your best.',
        'In the activity map, a check under a week marks a weekly goal met, and a ring marks a day that met a daily goal.',
      ],
      screenshot: {
        id: 'stats-writing-goal',
        alt: 'The Writing goal card: 3 entries a week, a full progress bar, 3 of 3 entries this week, Goal met this week, and the current and best streaks.',
        caption: 'A weekly goal, met this week.',
      },
    },
  ],
  tips: [
    'With **All Diaries**, Stats lists each diary’s goal and progress side by side.',
    'Choose **No goal** to remove it.',
  ],
  limits: [
    'A diary has one goal at most. Weeks start on your first day of the week (Monday unless you or your device say otherwise, in **Profile** › **Time and calendar**).',
    'A week or day still in progress does not break your streak.',
    'Quiet mode hides the goal and its progress.',
  ],
};

export default article;
