import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'filters',
  category: 'search-and-filters',
  title: 'Narrow the journal with filters',
  summary: 'Show only the entries with some tags, on a date, with a mood, from a period of your life or about someone.',
  route: '/journal',
  related: ['search-entries', 'saved-searches', 'life-eras', 'tags'],
  sections: [
    {
      heading: 'The filters',
      paragraphs: [
        'The filters sit under the search bar in **Journaling** › **Journal**. They all combine with each other, with the search and with the diary you are in.',
      ],
      steps: [
        '**Filter by tags...**: pick one or more of your tags.',
        '**Filter by date**: pick a day. The date picker only offers days that have entries.',
        'The visibility button goes round **All**, **Public**, **Private** and **Selected people**.',
        'The archive button goes round **Active** (the default, archived entries hidden), **Archived** and **All**.',
        '**Favorites**: only the entries you starred.',
        '**Filter by mood**: **With a mood**, **Without a mood**, **Good or very good**, **Low or very low**, or one mood.',
        '**Life era**: the entries from one period of your life. It shows once you have named eras in **Profile**.',
        '**Person**: the entries that mention someone. It shows once your entries mention people with `@`.',
      ],
      screenshot: {
        id: 'journal-filters',
        alt: 'The filter bar with the tag walks, the mood Good or very good and the life era The garden years selected, next to Favorites, Active, the Person menu and Reset Filters.',
        caption: 'Three filters at once: a tag, a mood and a life era.',
      },
    },
    {
      heading: 'Clear them',
      paragraphs: [
        '**Reset Filters** clears the search and every filter at once, and shows your active entries again.',
      ],
    },
  ],
  tips: [
    'The gear beside **Life era** opens your eras in **Profile**, and the button beside **Person** opens **People**.',
    'To come back to a combination often, keep it with **Saved searches**.',
    '**Random entry** and **Read** pick from the entries the filters show.',
  ],
  limits: [
    'Filters show entries from the diary you are in. Pick **All Diaries** to filter across all of them.',
  ],
};

export default article;
