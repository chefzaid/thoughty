import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-actions',
  category: 'writing',
  title: 'Star, pin, archive or listen to an entry',
  summary: 'The buttons on each entry and its More actions menu: favorites, pinned entries, the archive, reading aloud and links.',
  route: '/journal',
  related: ['editing-and-history', 'select-entries', 'filters', 'recycle-bin', 'reading-comfort', 'link-entries'],
  sections: [
    {
      heading: 'The buttons on an entry',
      steps: [
        '**Add to favorites** (the star) marks an entry you love. The **Favorites** filter then shows only those.',
        '**Pin entry** (the pin) keeps it at the top of the journal, marked **Pinned**. **Unpin entry** lets it go back to its day.',
        '**Listen** reads the entry aloud. **Read from here onwards** goes on through the next entries; press **Stop listening** to stop.',
        '**Edit**, **Write a reply**, **Discuss this entry** and **Rephrase entry** sit beside them, and **More actions** (the three dots) holds the rest.',
      ],
      paragraphs: [
        'Each entry also shows how many minutes it takes to read.',
      ],
    },
    {
      heading: 'More actions',
      paragraphs: [
        'The menu gathers what you do less often: open or share the entry’s link, share it as an image, privately or with selected people, print it, set a reminder to reread it, see its history, summarize it, start a new entry from it, move it or show it in other diaries, archive it, lock it with your PIN, or delete it.',
      ],
      screenshot: {
        id: 'entry-more-actions',
        alt: 'An entry card with its More actions menu open, listing Open entry permalink, Share entry, Share as image, Share privately…, Share with selected people, Print, Remind me to reread…, View history, Summarize entry, Use as a starting point, Move to diary…, Also in…, Archive entry, Lock with PIN and Delete.',
        caption: 'Everything you can do with one entry, in one menu.',
      },
    },
    {
      heading: 'Archive an entry',
      steps: [
        'Open **More actions** and choose **Archive entry**.',
        'The entry leaves the journal, which shows **Active** entries unless you choose otherwise.',
        'To see it again, set the archive button to **Archived** or **All**, then choose **Restore entry** in its menu.',
      ],
      paragraphs: [
        'Archiving hides an entry without deleting it: it keeps its text, files and history, and its open tasks still count.',
      ],
    },
    {
      heading: 'Its link',
      paragraphs: [
        '**Open entry permalink** opens the journal on that entry, with an address you can bookmark. **Share entry** offers it through your device’s share sheet, or copies the link where there is none. The link opens only for you, or for the members of a shared diary the entry is in: to let someone else read it, use **Share privately…**.',
      ],
    },
  ],
  tips: [
    'You choose how many entries can stay pinned in **Profile** › **Appearance** › **Pinned entries limit**: 3 unless you change it, up to 20.',
    'The voice that reads aloud, and whether it reads the dates, are in **Profile** › **Appearance**.',
    'To archive or delete many entries at once, press **Select** above the list.',
  ],
  limits: [
    'Once the limit is reached, pinning another entry says “You have reached the limit of pinned entries. Unpin one first.”',
    'Archived entries are left out of the public feed and of a book of your journal.',
    'Reading aloud uses your browser’s voices, which depend on your device and its languages.',
  ],
};

export default article;
