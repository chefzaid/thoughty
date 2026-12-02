import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'also-in-other-diaries',
  category: 'diaries-and-tags',
  title: 'Show an entry in several diaries',
  summary: 'Keep one entry in Travel and in Family at once, without copying it.',
  route: '/journal',
  related: ['diaries', 'move-to-diary', 'shared-diaries'],
  sections: [
    {
      heading: 'Show an entry in other diaries',
      steps: [
        'On the entry, press **More actions**, then **Also in…**.',
        'The dialog names the diary the entry was written in, its home. Tick the other diaries to show it in.',
        'Press **Save**.',
      ],
      paragraphs: [
        'The entry now shows in each diary’s journal, stats, writing goal, books and exports, and once in **All Diaries**. It is still one entry: one text, one history, one set of files. Its card lists its other diaries under **Also in**.',
        'Its home decides for it everywhere: who reads it, AI, the PIN lock and sharing stay the home diary’s.',
      ],
      screenshot: {
        id: 'also-in-dialog',
        alt: 'The Also show this entry in dialog: the entry was written in Travel, Garden is ticked and marked Shared, and a note says everyone in Garden will see the entry.',
        caption: 'Tick the diaries; a shared one says first who will see the entry.',
      },
    },
    {
      heading: 'When you write, or for many entries',
      steps: [
        'In the composer, press **Also in…** before **Save**: the new entry is saved in the diary shown and in the ones you tick.',
        'For entries already written, press **Select** above the journal and tick them, then **Also in…** in the bar. Pick a diary and press **Add to this diary** or **Remove from this diary**.',
      ],
    },
    {
      heading: 'Shared diaries',
      paragraphs: [
        'Ticking a shared diary says, before anything is saved, that everyone in it will see the entry. They read it there with your name on it, but only you change it: they cannot edit, delete or archive it, and they never see the diary it was written in.',
        'If you leave a shared diary, your entries shown there leave it too and stay in their own diaries.',
      ],
    },
    {
      heading: 'Deleting a diary',
      paragraphs: [
        'When some of the entries of a diary you delete are also in other diaries, **Delete Diary** asks what becomes of them, and says how many each choice touches: remove them from this diary only, so they stay in their other diaries, or delete them everywhere, to the recycle bin. Entries only in that diary move to your default diary, as before.',
      ],
      screenshot: {
        id: 'also-in-delete-diary',
        alt: 'The Delete Diary dialog for Travel: one entry is also in other diaries, with the two choices, remove it from Travel only or delete it everywhere.',
        caption: 'Choose what becomes of the entries also in other diaries.',
      },
    },
  ],
  tips: [
    'Moving an entry changes its home. Its other diaries stay, unless it moves into one of them.',
    'Deleting an entry sends it to the recycle bin from all its diaries at once; restoring it brings it back to all of them.',
  ],
  limits: [
    'A locked diary keeps to itself: its entries show in no other diary, and it shows no entry written elsewhere.',
    'A locked or sealed entry cannot be shown in a shared diary, and your memoir’s diary keeps only the memoir’s entries.',
    'An entry can be in at most 10 other diaries.',
  ],
};

export default article;
