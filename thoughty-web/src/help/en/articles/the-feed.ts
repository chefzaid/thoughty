import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-feed',
  category: 'sharing-and-social',
  title: 'Read the feed',
  summary: 'Other writers’ public entries, the people and topics you follow, your own public entries and your saved ones, in four tabs.',
  route: '/feed',
  related: ['follow-writers', 'likes-and-comments', 'saved-entries', 'mute-and-block', 'leaderboard', 'report-an-entry'],
  sections: [
    {
      heading: 'The four tabs',
      paragraphs: [
        'Open **Social** › **Feed**. **Community** shows every writer’s public entries, newest first, loading more as you scroll. **Following** keeps those of the writers and topics you follow. **My public entries** shows yours as others see them, and **Saved** the entries you saved.',
        'Entries shared with you alone carry a **Shared with you** mark.',
      ],
      screenshot: {
        id: 'feed-community',
        alt: 'The Feed page: the Leaderboard button, the Community, Following, My public entries and Saved tabs, the search box, and two entries by maya, the second marked Shared with you, each with its like, listen, Save, Write about this and comments buttons.',
        caption: 'The Community tab, with an entry shared with you.',
      },
    },
    {
      heading: 'Topics and search',
      paragraphs: [
        'Press a tag under an entry to open its topic: the public entries carrying that tag. **Follow the topic** adds them to your **Following** tab, and **Show every topic** closes it.',
        'The search box finds public entries by the words of their title, text and tags, with the journal’s search operators such as `"exact phrase"` and `-word`.',
      ],
    },
    {
      heading: 'New entries while you read',
      paragraphs: [
        'When a writer you follow publishes while the feed is open, **New entries from writers you follow** appears at the top. Nothing moves until you press **Show**, which loads the feed again from the top.',
      ],
      screenshot: {
        id: 'feed-new-entries',
        alt: 'The banner New entries from writers you follow with its Show button, above the first entry of the feed.',
        caption: 'The banner never says how many: press Show when you are ready.',
      },
    },
    {
      heading: 'More on each entry',
      paragraphs: [
        'The speaker button reads the entry aloud, or reads on through the following ones. **Write about this** opens the composer on a short quote of the entry and its author’s name, in a private entry dated today.',
      ],
    },
    {
      heading: 'Stay out of the feed',
      paragraphs: [
        'Every account shares in the feed, but your entries stay private until you make one public. To leave it, open **Profile** and, under **Public entries**, turn off **Share in the public feed**. Thoughty asks first, then makes every public entry private.',
        'You can still read the feed, follow, like and comment, and share entries with selected people. None of your entries can be public, and you are left out of the leaderboard and karma. Turning it back on makes nothing public again.',
      ],
    },
  ],
  tips: [
    'A notification about an entry opens it alone in the feed, with its comments open. **Show the whole feed** brings the rest back.',
  ],
  limits: [
    'Only public entries and entries shared with you appear. Private, archived, moderated and deleted entries never do, and moods are never shown.',
    'The banner shows on the **Community** and **Following** tabs, and not while a topic or a search is open.',
    'Updates without reloading need the app’s live connection. Without it, new entries are offered within a few minutes.',
    'The feed is not there while your server has paused sharing.',
  ],
};

export default article;
