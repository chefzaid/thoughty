import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages-notifications',
  category: 'messages',
  title: 'Unread messages and the bell',
  summary: 'Where Thoughty tells you about new messages, comments, likes and followers.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'likes-and-comments', 'quiet-mode', 'the-bell'],
  sections: [
    {
      heading: 'Unread messages',
      paragraphs: [
        'The menu counts your unread messages beside **Messages**, with a dot on the closed **Social** group. In **Conversations**, each conversation says how many are new.',
      ],
    },
    {
      heading: 'The bell',
      paragraphs: [
        'The bell beside quick capture shows how many notifications came since you last opened it. Opening it lists the 30 most recent: comments and likes on your public entries, likes on your comments, new followers, requests to follow you, and one line per conversation with unread messages, quoting the newest.',
        'Press a notification to open its entry in the feed or its conversation. Reading a conversation takes its notification away.',
      ],
      screenshot: {
        id: 'messages-bell',
        alt: 'The Notifications list: maya sent you a message, quoting it, marked New; sam liked “Walk by the river”, marked New; and sam commented on “Walk by the river”, quoting the comment.',
        caption: 'A conversation is one notification, however many messages came.',
      },
    },
    {
      heading: 'Live updates',
      paragraphs: [
        'While Thoughty is open, the counts and the bell change as soon as something happens. Without the live connection, they are read again every minute while the page is in front.',
      ],
    },
  ],
  tips: [
    'In quiet mode, the bell and the menu show a dot without the number.',
  ],
  limits: [
    'Notifications are only in the app: no email or push is sent for them.',
    'Nothing from a writer you muted or blocked, or who blocked you, comes in the bell. A muted writer’s messages still count beside **Messages**.',
    'The bell and Messages are not there while your server has paused sharing.',
  ],
};

export default article;
