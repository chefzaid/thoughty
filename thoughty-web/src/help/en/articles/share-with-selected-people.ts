import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-with-selected-people',
  category: 'sharing-and-social',
  title: 'Share an entry with selected people',
  summary: 'Let only some of your approved followers read an entry, one by one or through a saved list such as “Family”.',
  route: '/journal',
  related: ['entry-visibility', 'follow-writers', 'followers-by-approval', 'share-in-a-message'],
  sections: [
    {
      heading: 'Choose the people',
      steps: [
        'In the composer or the entry editor, press **Share with selected people**, the button with two people beside the lock button. On a saved entry, open **More actions** › **Share with selected people**.',
        'Tick one of **Your lists**, or people under **Approved followers**, or both.',
        'Press **Share**. The entry turns sky blue and is marked **Selected people** in your journal.',
      ],
      screenshot: {
        id: 'audience-dialog',
        alt: 'The Share with selected people dialog: its rule, Your lists with Walking friends ticked (2 people), Approved followers with maya and sam, and the Cancel and Share buttons.',
        caption: 'A list shares the entry with all its members at once.',
      },
    },
    {
      heading: 'What your readers see',
      paragraphs: [
        'Each person you chose finds the entry in their feed with a small **Shared with you** mark. They can like it, comment, save it and get its notifications, as for a public entry.',
        'No one is told they were left out, and no reader sees who else you chose. Only you see the list.',
        'To change who reads it, press its sky blue visibility button again: change the people, or press **Make private**.',
      ],
    },
    {
      heading: 'Keep lists of followers',
      steps: [
        'Open **Profile** › **Public entries** › **Lists of followers**.',
        'Press **New list**, give it a name and tick its **Members**, then press **Make list**.',
      ],
      paragraphs: [
        'Changing a list changes who reads every entry shared with it. Deleting a list asks first, and its members stop reading those entries unless you also chose them one by one.',
      ],
    },
  ],
  tips: [
    'In the journal, select several entries and press **Share with selected people** in the bar to share them all with the same people.',
    'The AI chat you share under such an entry is read by the same people, and no one else.',
  ],
  limits: [
    'Only your approved followers can be chosen. Someone who stops following you, whom you remove as a follower, or who is blocked either way stops reading the entry at once, and following again does not give it back.',
    'An entry shared this way never counts on the leaderboard and is never shown to anyone who is not signed in.',
    'A diary’s **Default Visibility** offers private or public only: you choose selected people entry by entry, or for several at once from **Select**.',
    'While sharing is paused, nothing can be newly shared this way and the lists are hidden. Entries already shared keep their readers.',
  ],
};

export default article;
