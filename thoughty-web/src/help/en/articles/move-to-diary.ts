import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'move-to-diary',
  category: 'diaries-and-tags',
  title: 'Move an entry to another diary',
  summary: 'Put an entry in the diary where it belongs, alone or with others.',
  route: '/journal',
  related: ['diaries', 'editing-and-history', 'tags'],
  sections: [
    {
      heading: 'Move one entry',
      steps: [
        'On the entry, press **More actions**, then **Move to diary…**.',
        'The dialog says which diary the entry is in now. Pick the new one.',
        'Press **Move**.',
      ],
      paragraphs: [
        'A message says where the entry went. You can also change the **Diary** field while editing the entry.',
      ],
      screenshot: {
        id: 'move-to-diary-dialog',
        alt: 'The Move to diary dialog listing the other diaries, Travel and Garden, with Cancel and Move buttons.',
        caption: 'Pick the diary, then press Move.',
      },
    },
    {
      heading: 'Move several entries',
      steps: [
        'Press **Select** above the journal list and tick the entries.',
        'In the bar that appears, choose **Move to diary** and the diary.',
      ],
    },
  ],
  tips: [
    'Moving changes only the diary. The text, visibility, history, files and links of the entry stay as they were.',
  ],
  limits: [
    'With a single diary, there is nowhere to move to, so the action is not shown.',
  ],
};

export default article;
