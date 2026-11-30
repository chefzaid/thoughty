import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-messages',
  category: 'messages',
  title: 'Delete messages for yourself',
  summary: 'Remove a message or a whole conversation from your Messages. The other writers keep theirs.',
  route: '/messages',
  related: ['messages', 'group-conversations', 'message-requests'],
  sections: [
    {
      heading: 'Delete a message',
      steps: [
        'Press the bin button beside the message’s time, **Delete this message for you**.',
        'Confirm. It leaves your conversation only.',
      ],
    },
    {
      heading: 'Delete a conversation',
      steps: [
        'Press **Delete conversation** at the top of the conversation.',
        'Confirm. Every message in it so far leaves your Messages.',
      ],
      paragraphs: [
        'If the other writer writes again, the conversation comes back with the new messages only. In a group, leave the group to stop getting its messages.',
      ],
    },
  ],
  limits: [
    'Deleting is for you alone: the other writers keep every message, and nothing tells them.',
    'There is no way to delete a message for the other writer, and a deletion cannot be undone.',
    'What you delete also leaves the unread counts, the bell and your data download.',
  ],
};

export default article;
