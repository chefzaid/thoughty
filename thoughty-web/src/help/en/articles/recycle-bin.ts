import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'recycle-bin',
  category: 'writing',
  title: 'Delete, undo and restore entries',
  summary: 'Deleted entries wait 30 days in the recycle bin, where you can bring them back.',
  route: '/recycle-bin',
  related: ['editing-and-history', 'diaries', 'the-menu', 'download-your-data', 'select-entries'],
  sections: [
    {
      heading: 'Delete an entry',
      steps: [
        'On the entry, press **More actions**, then **Delete**.',
        'Confirm with **Delete**. The entry goes to the recycle bin.',
        'A message offers **Undo** for 10 seconds. Press it to put the entry back where it was.',
      ],
    },
    {
      heading: 'Restore from the recycle bin',
      steps: [
        'Open **Data** › **Recycle bin**.',
        'Find the entry. It shows when it was deleted and how many days are left.',
        'Press **Restore**. The entry goes back to its diary, with its history and files.',
      ],
      paragraphs: [
        '**Restore all** brings every entry back at once.',
      ],
      screenshot: {
        id: 'recycle-bin',
        alt: 'The recycle bin with one deleted entry, its date, title and text, the days left before it is removed, and the Restore and Delete forever buttons.',
        caption: 'The recycle bin. Each entry says which diary it returns to.',
      },
    },
    {
      heading: 'Delete every entry at once',
      steps: [
        'In the journal, pick a diary in the tabs, or **All Diaries** for everything.',
        'Open **Data** › **Import/Export** and go down to the **Danger Zone**.',
        'Press **Delete All Entries**, then **Yes, Delete Everything** to confirm.',
      ],
      paragraphs: [
        'Every entry of that diary, or of your whole journal, goes to the recycle bin, where **Restore all** brings them back for 30 days. There is no **Undo** message for this one.',
      ],
    },
    {
      heading: 'Delete for good',
      paragraphs: [
        '**Delete forever** removes one entry with its history and files, after you confirm. **Empty recycle bin** does the same for all of them. This cannot be undone.',
      ],
    },
  ],
  tips: [
    'You can delete many entries at once: press **Select** above the list, tick them, then delete.',
    'If the entry’s diary was deleted meanwhile, it returns to your default diary.',
  ],
  limits: [
    'After 30 days in the recycle bin, an entry is removed for good.',
    'Entries in the recycle bin are hidden everywhere else: search, stats, books and exports leave them out.',
  ],
};

export default article;
