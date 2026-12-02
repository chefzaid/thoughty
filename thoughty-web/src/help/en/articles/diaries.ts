import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diaries',
  category: 'diaries-and-tags',
  title: 'Keep separate diaries',
  summary: 'Make a diary for each part of your life, each with its own name, emoji, color and settings.',
  route: '/diaries',
  related: ['move-to-diary', 'tags', 'first-entry', 'writing-goals', 'diary-ai-choice', 'pin-lock', 'writing-reminder-email', 'shared-diaries'],
  sections: [
    {
      heading: 'Create a diary',
      steps: [
        'Open **Data** › **Manage Diaries**, or press **Manage Diaries** (the gear) at the end of the diary tabs.',
        'Under **New Diary**, pick an emoji and type a **Diary Name**.',
        'Choose a **Color**, and whether new entries are **Private** or **Public** by default.',
        'If you like, set a **Writing goal**, a **Default template** and the **AI** choice.',
        'Press **Create Diary**.',
      ],
      screenshot: {
        id: 'diaries-page',
        alt: 'The Manage Diaries page with the New Diary form at the top and a list of three diaries below, Personal marked as the default diary.',
        caption: 'Manage Diaries: the form for a new diary, then your diaries.',
      },
    },
    {
      heading: 'Switch between diaries',
      paragraphs: [
        'The tabs above the composer show one diary at a time, or **All Diaries**. The diary you pick decides where a new entry goes and what the journal, stats, books and exports show.',
        'With **All Diaries** selected, a new entry goes to your default diary.',
      ],
    },
    {
      heading: 'Change, reorder or delete a diary',
      steps: [
        '**Edit** (the pencil) changes its name, emoji, color and settings.',
        '**Set as Default** (the star) makes it your default diary.',
        'Drag a diary by its handle to change the order of the tabs.',
        '**Delete** (the bin) asks what becomes of its entries: move them to your default diary, or send them to the recycle bin. Entries also shown in other diaries can stay there. See Show an entry in several diaries.',
      ],
    },
  ],
  tips: [
    'A **Default template** starts every new entry of the diary from a template, while the composer is empty.',
    'The **AI** choice can keep a diary away from every AI feature: **On**, **Off**, **Ask each time** or **My own model only**.',
    'To write a diary with other writers, press **Share** on it: see Write a diary together.',
  ],
  limits: [
    'Two diaries cannot have the same name, whatever the capital letters.',
    'Your default diary cannot be deleted. Make another diary the default first.',
  ],
};

export default article;
