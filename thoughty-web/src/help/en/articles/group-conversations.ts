import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'group-conversations',
  category: 'messages',
  title: 'Talk in a group',
  summary: 'Make a group of up to 20 writers, name it, add members, or leave it.',
  route: '/messages',
  related: ['messages', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Make a group',
      steps: [
        'In **Social** › **Messages**, press **New group** under **Write to**.',
        'Tick at least 2 **Members** among the writers you follow who follow you back.',
        'If you like, give it a **Name**, up to 80 characters. Without one, the group shows its members’ names.',
        'Write the **First message** and press **Create the group**.',
      ],
      paragraphs: [
        'The members need not follow each other, and every member can write.',
      ],
    },
    {
      heading: 'Inside the group',
      paragraphs: [
        '**Members** above the messages lists you and the others, the writer who made it marked “made the group”. Each message shows its writer’s name.',
      ],
      screenshot: {
        id: 'messages-group',
        alt: 'The group Sunday walkers: Members with You (made the group), maya and sam, the Rename and Leave group buttons, and three messages, one from you and one each from sam and maya.',
        caption: 'The writer who made the group can rename it and add members.',
      },
    },
    {
      heading: 'Rename it or add a member',
      paragraphs: [
        'Only the writer who made the group can **Rename** it (empty takes the name away) and add a writer who follows them back with **Writer to add** and **Add**. A new member gets the messages sent from then on.',
      ],
    },
    {
      heading: 'Leave a group',
      paragraphs: [
        'Press **Leave group** and confirm. The group leaves your Messages, the bell and the unread count, and you get nothing more from it. The messages you wrote stay with the others, under your name.',
        'Once the writer who made it has left, the group goes on, but no one can add members or rename it any more.',
      ],
    },
  ],
  limits: [
    'A group holds 20 writers at most, you included, unless your server’s admins set another number; a group they lowered it for keeps its members.',
    'A writer blocked by the group’s maker, or who blocked them, cannot be added. Two members blocked either way stay in the group, and neither sees the other’s messages there.',
  ],
};

export default article;
