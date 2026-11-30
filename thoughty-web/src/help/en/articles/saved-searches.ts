import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'saved-searches',
  category: 'search-and-filters',
  title: 'Save a search',
  summary: 'Keep a search, its filters and its diary under a name, and show them again in one click.',
  route: '/journal',
  related: ['filters', 'search-entries', 'calendar-view', 'book-sources'],
  sections: [
    {
      heading: 'Save the current search',
      steps: [
        'In the journal, set up the search, filters and diary you want, such as your favorites tagged “family” in the Personal diary.',
        'Press **Saved searches** in the journal’s tools.',
        'Type a **Name** and press **Save current filters**. The line under the name says what will be saved.',
      ],
      screenshot: {
        id: 'saved-searches-dialog',
        alt: 'The Saved searches dialog listing Garden diary, Good days outside and Hard days, each with what it shows and a pencil and a bin button, and below them the Name field and the Save current filters button.',
        caption: 'Three saved searches. Each line says the diary and filters it keeps.',
      },
    },
    {
      heading: 'Show, rename or delete one',
      steps: [
        'Press **Saved searches**, then the name of a search. The journal shows it, and the button now names it.',
        'Press the pencil to rename it, then **Save name**.',
        'Press the bin to delete it, after you confirm.',
      ],
      paragraphs: [
        'The address of the journal names the search shown, so you can bookmark it or open it on another device. As soon as you change a filter, the journal stops showing the saved search; the search itself is kept.',
      ],
    },
  ],
  tips: [
    'A saved search can keep a life era and a person too.',
    'The book converter can make a book from a saved search.',
  ],
  limits: [
    'You can keep up to 50 saved searches.',
    'Deleting a saved search also deletes the book versions saved from it. The confirmation says how many, so you can download them first.',
  ],
};

export default article;
