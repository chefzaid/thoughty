import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-in-a-message',
  category: 'messages',
  title: 'Share an entry in a message',
  summary: 'Send one of your public entries to a writer or a group, with a message, to talk about it.',
  route: '/journal',
  related: ['messages', 'group-conversations', 'entry-visibility', 'share-with-selected-people'],
  sections: [
    {
      heading: 'Share it',
      steps: [
        'On a public entry in your journal, press **Discuss this entry** › **With someone**. Where AI is off, the button opens the dialog straight away.',
        'Write **Your message**.',
        'Choose a writer under **Write to**, or a group under **Or in a group**.',
        'Press **Send and open the conversation**.',
      ],
      screenshot: {
        id: 'discuss-with-someone',
        alt: 'The Discuss with someone dialog for Walk by the river, May 13, 2026: its rule, a message in Your message, maya chosen under Write to, Sunday walkers under Or in a group, and the Send and open the conversation button.',
        caption: 'Each reader sees the entry only while they can read it in the feed.',
      },
    },
    {
      heading: 'In the conversation',
      paragraphs: [
        'The message shows “Shared entry:” with the entry’s title or day, and **Open in the feed**, which opens it with its comments.',
        'Once the entry is made private, archived, moderated or deleted, the message says “The entry shared here is no longer public.” and keeps its text.',
      ],
    },
  ],
  limits: [
    'Only a public entry can be shared, or an entry shared with selected people, and then only with one of them or a group whose other members are all among them.',
  ],
};

export default article;
