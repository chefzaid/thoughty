import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'first-entry',
  category: 'getting-started',
  title: 'Write your first entry',
  summary: 'Type a few lines in the journal, add a tag, and save.',
  route: '/journal',
  related: ['composer', 'diaries', 'tags', 'templates'],
  sections: [
    {
      heading: 'Write and save',
      steps: [
        'Open **Journaling** › **Journal**. The writing box, the composer, is at the top of the page.',
        'Click in **What\'s on your mind?** and write.',
        'In the **tags...** field, type a word for what the entry is about and press `Enter`.',
        'Press **Save**.',
      ],
      paragraphs: [
        'Your entry appears in the list below, under today’s date.',
      ],
      screenshot: {
        id: 'first-entry-composer',
        alt: 'The composer with a short entry about a walk, the title Evening walk, the tag walks and the Save button.',
        caption: 'A first entry, ready to save.',
      },
    },
    {
      heading: 'What is filled in for you',
      paragraphs: [
        'The date is today. Change it in the date field to write about another day.',
        'The entry goes to the diary selected in the tabs above the composer. With **All Diaries** selected, it goes to your default diary.',
        'A new entry is private: only you can read it, unless the diary’s default visibility says otherwise.',
      ],
    },
    {
      heading: 'Add more if you like',
      paragraphs: [
        'All of these are optional: a **Title (optional)**, a time of day, a mood from **Very low** to **Very good**, and a few feelings. The composer article explains each one.',
      ],
    },
  ],
  tips: [
    'Press `Ctrl+N` from the journal to jump to a new entry.',
    'What you type is saved as a draft while you write, so you can close the page and pick up later.',
  ],
  limits: [
    'An entry needs at least one tag, unless automatic tagging is on (**Profile** › **AI Configuration** › **Automatic Tag Limit** above 0).',
  ],
};

export default article;
