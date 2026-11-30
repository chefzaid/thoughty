import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-summary',
  category: 'ai',
  title: 'Summarize a long entry',
  summary: 'Get a short summary of one entry, and say what to bring out or leave aside.',
  route: '/journal',
  related: ['ai-chat', 'ai-overview', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Summarize an entry',
      steps: [
        'On the entry, open **More actions** and choose **Summarize entry**.',
        'If you like, write in **Emphasize** what the summary should bring out, and in **Leave out** what it should skip, such as names.',
        'Press **Generate summary**.',
      ],
      paragraphs: [
        'The summary shows in the dialog. **Copy summary** copies it, and **Regenerate** writes another with the same choices. The entry itself does not change.',
      ],
    },
  ],
  tips: [
    '**Leave out** is handy before you share a summary of something personal.',
  ],
  limits: [
    'Only that entry is sent, with what you wrote in **Emphasize** and **Leave out**.',
    'Entries in a diary whose **AI** is **Off** have no **Summarize entry**. With **Ask each time**, the dialog first shows what would be sent.',
  ],
};

export default article;
