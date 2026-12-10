import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'year-in-review',
  category: 'stats-and-moods',
  title: 'Your year in review',
  summary: 'A year of writing compared with the year before, with your themes, moments to reread and the mood of your year.',
  route: '/review',
  related: ['stats-overview', 'moods', 'on-this-day', 'email-choices'],
  sections: [
    {
      heading: 'Open your review',
      steps: [
        'Open **Insights** › **Year in review**.',
        'Pick the **Year**, and the **Diaries** to include.',
      ],
      paragraphs: [
        'At the top: your entries, words and writing days, compared with the year before when it has entries, then your longest streak, favorites, and photos and files.',
      ],
      screenshot: {
        id: 'year-in-review',
        alt: 'The top of the year in review for 2025: the Year and Diaries menus, and the year’s entries, words, writing days, longest streak, favorites and files.',
        caption: 'Your year in numbers. Pick another year at the top.',
      },
    },
    {
      heading: 'What follows',
      steps: [
        '**What filled your pages**: your top tags, and those **New this year**.',
        '**Moments to reread**: your first and last entries of the year, your longest, and favorites. **Read in journal** opens one.',
        '**Month by month** and **When you write**.',
        '**The mood of your year**: drawn from the moods you recorded. Without them, **Read the mood of my year** asks AI to read a sample of your entries.',
      ],
    },
    {
      heading: 'Keep or share it',
      paragraphs: [
        'Your review is private. Under **Share or keep**, **Print or save as PDF** prints it as a small booklet. **Share a summary** lets you edit a short text and post it to the public feed as an entry, with or without your top themes.',
      ],
    },
  ],
  tips: [
    'With Life tracking on, a Life tracking part follows the moments to reread: your life score and each area’s for the year, your best and hardest months, and what you did in each log. Quiet mode leaves out how many items each log holds.',
    'Turn on **Year in review by email** in **Profile** to get a summary of your year on January 1.',
  ],
  limits: [
    'Reading the mood with AI only works while AI is on, and sends up to five entries a month, their first 600 characters.',
    'Sharing a summary is not offered while public sharing is paused.',
  ],
};

export default article;
