import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-entries',
  category: 'sharing-and-social',
  title: 'Save entries to read again',
  summary: 'Keep other writers’ entries in a private Saved list. The writer is not told.',
  route: '/feed',
  related: ['the-feed', 'likes-and-comments', 'mute-and-block'],
  sections: [
    {
      heading: 'Save an entry',
      steps: [
        'Under another writer’s entry in the feed, press **Save** (the bookmark).',
        'Find it again in the feed’s **Saved** tab, the most recently saved first.',
        'Press the bookmark again to take it out of the list.',
      ],
      paragraphs: [
        'Only you see your Saved list. The writer is not told, and a save counts in no like, karma, badge or leaderboard.',
      ],
    },
  ],
  limits: [
    'An entry leaves every Saved list for good once it stops being shared: made private or locked, archived, moderated or deleted.',
    'Blocking a writer, or being blocked by them, takes their entries out of your list for good.',
    'Your own entries cannot be saved.',
  ],
};

export default article;
