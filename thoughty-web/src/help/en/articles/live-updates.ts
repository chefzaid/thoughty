import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'live-updates',
  category: 'troubleshooting',
  title: 'New messages and notifications are slow to show',
  summary: 'How Thoughty shows new messages, notifications and comments as they happen, and what it does when the live connection is down.',
  route: '/messages',
  related: ['the-bell', 'messages-notifications', 'the-feed', 'offline'],
  sections: [
    {
      heading: 'What is live',
      paragraphs: [
        'While Thoughty is open, a live connection brings at once new messages, the bell’s notifications, the comments and likes of an entry whose comments you have open, and the banner of new entries in the feed.',
      ],
    },
    {
      heading: 'When the live connection is down',
      paragraphs: [
        'Thoughty still checks on its own, only less often: an open conversation every 20 seconds, the bell every minute while the page is in front, and the feed now and then. The connection comes back by itself, trying again after a wait that grows up to a minute.',
      ],
      steps: [
        'Wait a minute, or reload the page.',
        'Check your connection. Some company networks and VPNs block live connections: the checks above keep working there.',
        'If you were signed out on another device or changed your password, sign in again.',
      ],
    },
  ],
  limits: [
    'The live connection, the bell and messages are there only while your server allows sharing.',
    'Nothing comes as a phone notification or an email: notifications are only in the app.',
  ],
};

export default article;
