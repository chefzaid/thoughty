import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'editing-and-history',
  category: 'writing',
  title: 'Edit an entry and see its history',
  summary: 'Change an entry at any time. Each earlier version is kept, and you can read or delete it.',
  route: '/journal',
  related: ['recycle-bin', 'move-to-diary', 'composer', 'rephrase', 'shared-diaries', 'entry-actions', 'link-entries'],
  sections: [
    {
      heading: 'Edit an entry',
      steps: [
        'In the journal, find the entry and press **Edit** (the pencil at the top right of its card).',
        'Change the text, the title, the tags, the mood or anything else.',
        'Press **Save**, or **Cancel** to leave it as it was.',
      ],
    },
    {
      heading: 'See earlier versions',
      steps: [
        'On the entry, press **More actions** (the three dots).',
        'Choose **View history**.',
        'Each earlier version is listed, newest first, with its date and text. Press the bin next to one to delete that version.',
      ],
      paragraphs: [
        'An entry you never changed says **No previous versions**.',
      ],
      screenshot: {
        id: 'entry-history',
        alt: 'An entry card with its history open below it, showing one earlier version of the text with its date.',
        caption: 'The history of an entry edited once.',
      },
    },
  ],
  tips: [
    'Each time you save a change, the version before it goes into the history.',
    'Ticking a task from the journal is a change too, and it is kept in the history.',
    'In a shared diary, any member can edit an entry, and each earlier version says who changed it.',
  ],
  limits: [
    'A sealed time capsule cannot be edited until it opens, and it has no history.',
  ],
};

export default article;
