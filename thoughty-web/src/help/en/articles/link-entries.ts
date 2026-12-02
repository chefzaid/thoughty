import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'link-entries',
  category: 'writing',
  title: 'Link entries, and reply to your past self',
  summary: 'Link one entry to another by its date, see what links to it, answer an old entry, or start a new one from it.',
  route: '/journal',
  related: ['composer', 'markdown', 'entry-actions', 'shared-diaries', 'templates', 'open-tasks'],
  sections: [
    {
      heading: 'Link to another entry',
      paragraphs: [
        'Write the day in double brackets: `[[2026-05-12]]` links to that day’s entries, and `[[2026-05-12#2]]` to its second entry. In the journal, the link opens that entry, and **Back to source entry** brings you back.',
        'Entries of the same day are numbered: those without a time first, in the order you drag them in (**Drag to reorder**), then those with a time, by time. The number beside an entry’s date is the one to link with, and adding or changing a time never changes it, so your links keep working.',
      ],
    },
    {
      heading: 'See what links here',
      paragraphs: [
        'An entry that other entries link to lists them under **Backlinks**, with how many. Each one opens the entry that links here. The list follows your changes at once: link to an entry, and it shows there as soon as you save.',
      ],
    },
    {
      heading: 'Reply to your past self',
      steps: [
        'On an entry from an earlier day, press **Write a reply** (the curved arrow beside **Edit**).',
        'The composer opens with the first sentence of the entry as a quote and a link to it, then an empty line where you write.',
        'Write your reply and press **Save**. It is dated today, and the old entry now lists it under **Backlinks**.',
      ],
      screenshot: {
        id: 'entry-reply',
        alt: 'The composer holding a reply: the quote “Too many meetings and not enough air.” from the entry of May 8, its link [[2026-05-08#1]], and the reply written below it.',
        caption: 'A reply quotes the old entry and links back to it.',
      },
      paragraphs: [
        'A reply to a private entry is always private, whatever the diary’s default visibility. It takes no tags, so add one before you save.',
      ],
    },
    {
      heading: 'Start a new entry from an old one',
      steps: [
        'On the entry, open **More actions** and choose **Use as a starting point**.',
        'The composer fills with a fresh copy of its text, tags and format, every task unticked, ready for this week’s plan or packing list.',
      ],
      paragraphs: [
        'The copy leaves behind the title, date, time, mood, feelings and files, and starts with the diary’s default visibility. The old entry does not change.',
      ],
    },
  ],
  tips: [
    'If the composer already holds a draft, both ask first with **Replace your draft?**: press **Replace draft**, or cancel to keep it.',
    'In a shared diary, add a co-writer’s name to link to their entry: `[[2026-05-12#1@maya]]`.',
  ],
  limits: [
    '**Write a reply** is offered on entries dated before today, and neither action on a sealed time capsule.',
    'A picture placed in the old entry’s text becomes its description in the copy, since the picture stays with the old entry.',
  ],
};

export default article;
