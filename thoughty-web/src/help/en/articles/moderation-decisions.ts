import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'moderation-decisions',
  category: 'moderation',
  title: 'When a decision concerns you',
  summary: 'What you see when an admin acts on one of your entries, and what stays untouched.',
  route: '/journal',
  related: ['appeal-a-decision', 'report-an-entry', 'entry-visibility', 'private-share-links', 'sharing-paused'],
  sections: [
    {
      heading: 'The notice',
      paragraphs: [
        'When an admin acts on reports about your entry, the bell tells you what was decided and the reason, never who reported it, with **Appeal this decision**. A dismissed report tells you nothing.',
      ],
      screenshot: {
        id: 'moderation-notice',
        alt: 'A notification: An admin asks you to make “Walk by the river” private by May 21, 2026 at 11:59 PM. If it is still shared then, it will be hidden from the feed. Reason: Something else. Below it, Appeal this decision.',
        caption: 'Each decision comes with a way to appeal it.',
      },
    },
    {
      heading: 'What an admin can decide',
      paragraphs: [
        'Ask you to make the entry private by a date. If it is still shared then, it is hidden from the feed on its own.',
        'Hide the entry, or remove it, from the feed.',
        'Suspend your sharing until a date, or stop it for good.',
      ],
    },
    {
      heading: 'While your sharing is suspended or stopped',
      paragraphs: [
        'None of your shared entries reaches anyone: they leave the feed, its comments and likes, and messages that shared them. You cannot make an entry public or share it with selected people, nor comment on anyone’s entry, and an import brings everything in private.',
        'When a suspension ends, or an admin lifts it, your entries come back to the feed and the bell says your public sharing is restored.',
      ],
    },
    {
      heading: 'What stays untouched',
      paragraphs: [
        'Your private journal, likes, follows, saves and messages are untouched. You can still edit an entry already shared, or make it private, and your private share links keep working.',
      ],
    },
  ],
  limits: [
    'Entries hidden or removed by moderation stay hidden even after your sharing is restored.',
  ],
};

export default article;
