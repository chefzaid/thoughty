import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sharing-paused',
  category: 'troubleshooting',
  title: 'Sharing is paused',
  summary: 'Why you cannot make an entry public or share a link: your server paused sharing, a moderation decision, or a lock.',
  route: '/feed',
  related: ['entry-visibility', 'private-share-links', 'moderation-decisions', 'pin-lock', 'feature-turned-off'],
  sections: [
    {
      heading: 'Your server paused sharing',
      paragraphs: [
        'The feed leaves the menu, and its page says “Sharing is turned off for now: the feed and private links are paused. Nothing you shared was changed, and it all comes back when sharing is on again.” New entries are saved private, a private entry cannot be made public or shared with selected people, and the bell and messages are not there.',
        'People who open one of your private links see **Sharing is paused**: “Shared links are turned off for now. This one has not been removed: try again later.”',
        'Entries already public stay public, and you can still edit them or make them private. Everything is back as it was when sharing is on again.',
      ],
    },
    {
      heading: 'Your account’s sharing is paused',
      paragraphs: [
        '“Sharing is paused on your account for now, after a moderation decision (see your notifications). You can still write privately.” The bell says what was decided, until when, and offers **Appeal this decision**.',
      ],
    },
    {
      heading: 'One entry stays private',
      paragraphs: [
        '“Locked diaries and entries stay private. Remove the lock first.” A locked entry cannot be shared, and its links stop opening while it is locked. A sealed time capsule stays private until it opens.',
      ],
    },
  ],
  limits: [
    'Only whoever runs your server can turn sharing back on.',
  ],
};

export default article;
