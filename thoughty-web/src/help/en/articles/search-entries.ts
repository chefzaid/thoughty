import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'search-entries',
  category: 'search-and-filters',
  title: 'Search your entries',
  summary: 'Find entries by the words in their title, text or tags, with exact phrases, left-out words and OR.',
  route: '/journal',
  related: ['filters', 'saved-searches', 'meaning-search', 'tags'],
  sections: [
    {
      heading: 'Search by words',
      steps: [
        'Open **Journaling** › **Journal**. The search bar is above your entries.',
        'Type a word in **Search content...**. The list shows the matching entries as you type, with the words found marked in yellow.',
        'Choose the order: **Best match** puts the closest entries first, **Newest first** sorts them by date.',
      ],
      paragraphs: [
        'The search looks in titles, text and tags, in the diary you are in or in **All Diaries**.',
      ],
      screenshot: {
        id: 'journal-search',
        alt: 'The search bar with the word garden typed, the help line under it, the Best match and Newest first buttons, and the first entry found with garden marked in yellow.',
        caption: 'A search for one word. The help line under the bar shows while you search.',
      },
    },
    {
      heading: 'Search more precisely',
      paragraphs: [
        'The search understands English, French and Spanish. It finds other forms of a word (`walk` also finds `walking`), ignores accents, and completes the last word you type.',
      ],
      steps: [
        'Put words in quotes to find them together: `"old bridge"`.',
        'Put a minus before a word to leave out the entries with it: `garden -tomatoes`.',
        'Write `OR` between two words to find entries with either: `beach OR lake`.',
      ],
    },
  ],
  tips: [
    'Combine a search with the filters next to it, such as a tag, a mood or a period of your life.',
    'Search for an idea rather than a word with **Meaning**, when AI is on.',
  ],
  limits: [
    'Entries in the recycle bin and sealed time capsules are never found.',
    'Search stays fast on very large journals. It looks in your own entries and in those of the diaries shared with you, each showing who wrote it.',
  ],
};

export default article;
