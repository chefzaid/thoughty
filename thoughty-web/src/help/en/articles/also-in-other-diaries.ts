import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'also-in-other-diaries',
  category: 'diaries-and-tags',
  title: 'Show an entry in several diaries',
  summary: 'Keep one entry in Travel and in Family at once with Also in…, without copying it.',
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
        alt: 'The Also show this entry in dialog: the entry was written in Travel, with a link to how an entry in several diaries works, Garden is ticked and marked Shared, and a note says everyone in Garden will see the entry.',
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
        '**Delete Diary** first counts your entries in the diary, then asks what becomes of them, each choice saying how many entries it touches. Only the questions that apply are asked.',
        'Entries only in that diary: move them to your default diary, or delete them, to the recycle bin.',
        'Entries also in other diaries: remove them from this diary only, so they stay in their other diaries, or delete them everywhere, to the recycle bin.',
        'Each question starts on the choice that loses nothing (move, and remove from this diary only), so pressing **Delete** at once keeps every entry. Entries sent to the recycle bin come back to your default diary when restored.',
      ],
      screenshot: {
        id: 'also-in-delete-diary',
        alt: 'The Delete Diary dialog for Travel: one question for the entries only in Travel, move them to the default diary or delete them, and one for the entry also in other diaries, remove it from Travel only or delete it everywhere; the first choice of each is selected.',
        caption: 'Choose what becomes of each kind of entry; the selected choices keep them all.',
      },
    },
    {
      heading: 'Exporting and importing again',
      paragraphs: [
        'An export lists every diary an entry is in. Importing any Thoughty export (JSON, Markdown, text, CSV or the Markdown archive) shows each entry in its other diaries again: they are matched by name among your diaries, then the diaries shared with you, and a private diary is made for a name you have none of.',
        'The import summary says how many of those links came back, how many were left out (the diary the entry is imported into, a locked diary, your memoir’s, a diary you cannot write in, or past 10) and which diaries it made.',
      ],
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
