import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'leaderboard',
  category: 'sharing-and-social',
  title: 'The leaderboard and your achievements',
  summary: 'See the most active writers and the most liked and commented entries, and your own karma and badges.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'stats-overview'],
  sections: [
    {
      heading: 'The leaderboard',
      steps: [
        'In **Social** › **Feed**, press **Leaderboard**.',
        'Choose **This week**, **This month**, **This year** or **All time**.',
      ],
      paragraphs: [
        'It lists the **Most active writers**, the **Most liked entries** and the **Most commented entries**.',
      ],
      screenshot: {
        id: 'leaderboard',
        alt: 'The Leaderboard page for This month: Most active writers, maya first with 2 public entries, then sam, robin and lena with 1 each.',
        caption: 'Only public entries count.',
      },
    },
    {
      heading: 'Your achievements',
      paragraphs: [
        '**Profile** › **Achievements** shows your **Karma**, the likes and comments others gave your public entries and comments plus your followers, and ten badges, such as writing streaks and likes received. Only you see this section.',
      ],
    },
  ],
  limits: [
    'Only public entries shown in the feed count. Entries shared with selected people, and likes and comments by writers on their own entries, never do.',
    'Quiet mode hides **Achievements**.',
  ],
};

export default article;
