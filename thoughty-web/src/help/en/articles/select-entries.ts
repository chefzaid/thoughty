import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'select-entries',
  category: 'writing',
  title: 'Work on many entries at once',
  summary: 'Select entries in the journal, then delete, archive, tag, move, share or rephrase them together, or make a book of them.',
  route: '/journal',
  related: ['entry-actions', 'recycle-bin', 'move-to-diary', 'also-in-other-diaries', 'entry-visibility', 'book-sources', 'rephrase'],
  sections: [
    {
      heading: 'Select entries',
      steps: [
        'In **Journaling** › **Journal**, press **Select** above the list. A box appears on each entry.',
        'Tick the entries you want, or **Select all** for the entries loaded so far (when more match, it says how many of how many it selects).',
        'A bar appears with what you can do to them, and how many are selected.',
      ],
      paragraphs: [
        'Set the diary, search and filters first to narrow the list, such as one tag or one month. **Clear** unticks them all, and **Cancel selection** leaves.',
      ],
      screenshot: {
        id: 'bulk-bar',
        alt: 'The bar of bulk actions saying 2 selected, with Delete, Make public, Make private, Archive, Unarchive, Make a book, Share with selected people, Rephrase, Add tags, Move to diary, Also in… and Clear, over the journal and its ticked entry Walk by the river.',
        caption: 'Two entries selected, and what you can do with them.',
      },
    },
    {
      heading: 'What you can do',
      steps: [
        '**Delete** sends them to the recycle bin, with **Undo** for 10 seconds.',
        '**Make public** or **Make private** changes who reads them; **Share with selected people** shares them all with the same people.',
        '**Archive** and **Unarchive** hide them from the journal or bring them back.',
        '**Add tags** adds the tags you pick to each of them, and keeps the ones they have.',
        '**Move to diary** puts them in another diary, and **Also in…** shows them in other diaries too, or takes them out.',
        '**Rephrase** rewrites them with AI, and **Make a book** opens the book converter with them.',
      ],
    },
  ],
  tips: [
    'Making entries public first checks the people they name, as for one entry.',
    'A notice says when a bulk action could not be done, and a bulk rephrase counts the entries changed, left as they were and not rephrased.',
  ],
  limits: [
    'A bulk action changes only your own entries: another member’s entries of a shared diary stay as they are, and sealed time capsules keep their tags, diary and privacy.',
    'An entry holds up to 20 tags: **Add tags** stops there.',
    '**Make public**, **Rephrase** and **Make a book** are not offered while public sharing, AI or the book converter is off, and **Make public** is not offered while **Share in the public feed** is off.',
  ],
};

export default article;
