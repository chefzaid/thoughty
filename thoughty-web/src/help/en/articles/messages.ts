import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'messages',
  category: 'messages',
  title: 'Write to another writer',
  summary: 'Send private messages to the writers you follow who follow you back, one to one.',
  route: '/messages',
  related: ['group-conversations', 'message-requests', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Start a conversation',
      steps: [
        'Open **Social** › **Messages**.',
        'Under **Write to**, choose a writer. It opens your conversation with them, the same one each time.',
        'Write your message and press **Send**, or `Enter`. `Shift+Enter` starts a new line.',
      ],
      screenshot: {
        id: 'messages-conversation',
        alt: 'The Messages page: Write to with maya and sam and the New group button, the Conversations list with Sunday walkers and maya, and the conversation with maya, whose first message shares the entry Walk by the river with an Open in the feed link, under the Write a message field and its Send button.',
        caption: 'Your messages are on the right, theirs on the left.',
      },
    },
    {
      heading: 'Your conversations',
      paragraphs: [
        '**Conversations** lists those with at least one message, the most recent first, with the newest message and how many of theirs you have not read.',
        'A conversation shows its 50 newest messages; **Show earlier messages** loads the rest. Opening it marks it read.',
        'While Thoughty is open, a new message shows in the conversation at once. Without the live connection, the conversation is read again every 20 seconds while the page is in front.',
      ],
    },
    {
      heading: 'When you stop following each other',
      paragraphs: [
        'Once either of you stops following the other, the conversation can still be read but not answered. A block hides it from both of you while it lasts.',
      ],
    },
  ],
  tips: [
    'The privacy blur blurs your messages too.',
    'A writer you do not follow each other with can still write to you once, if you accept message requests.',
  ],
  limits: [
    'A message is plain text, up to 2,000 characters. One that could not be sent stays in the field with the reason.',
    'Messages are not there while your server has paused sharing.',
    'Messages come only in the app: no email or push is sent for them.',
  ],
};

export default article;
