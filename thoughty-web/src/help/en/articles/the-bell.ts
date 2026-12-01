import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-bell',
  category: 'notifications-and-emails',
  title: 'The bell and what it tells you',
  summary: 'Comments, likes, new followers, follow requests, messages and moderation decisions, in one list in the menu.',
  route: '/journal',
  related: ['messages-notifications', 'quiet-mode', 'likes-and-comments', 'followers-by-approval', 'live-updates', 'writing-reminder-email'],
  sections: [
    {
      heading: 'What comes in the bell',
      paragraphs: [
        'The bell beside quick capture in the menu tells you when someone comments on one of your public entries, likes it or likes your comment, likes or comments on an AI chat you shared under an entry, starts following you, or asks to follow you while **Followers by approval** is on. Unread messages come in it too, one line per conversation, and so does a moderation decision about one of your entries, with **Appeal this decision**.',
        'The number on the bell counts what came since you last opened it (99+ past 99).',
      ],
      screenshot: {
        id: 'notifications-bell',
        alt: 'The Notifications list: ines asks to follow you, maya commented on Walk by the river with her comment quoted, and sam liked Walk by the river, all marked New; then sam liked your comment, and lena started following you.',
        caption: 'Each kind of notification, newest first. The new ones are marked New.',
      },
    },
    {
      heading: 'Open it',
      steps: [
        'Press the bell. The 30 most recent notifications are listed, newest first, and opening the list marks them all read.',
        'Press a notification about an entry to open it in the feed with its comments, and **Show the whole feed** to go back. A message opens its conversation; a new follower has no link.',
        'Press `Esc` to close the list.',
      ],
    },
    {
      heading: 'When a notification goes away',
      paragraphs: [
        'Notifications are read from the likes, comments and follows themselves: a like taken back, a comment removed or hidden, a follow ended or an entry made private takes its notification away. Reading a conversation takes its line away.',
      ],
    },
  ],
  tips: [
    'In quiet mode, the bell shows a dot instead of the number.',
  ],
  limits: [
    'Notifications are only in the app: Thoughty sends no email or phone notification for them. The writing reminder is the one notification that can come to your phone or computer (**Writing reminder on this device** in **Profile**).',
    'Nothing comes from a writer you muted or blocked, or who blocked you.',
    'The bell is not there while your server has paused sharing.',
  ],
};

export default article;
