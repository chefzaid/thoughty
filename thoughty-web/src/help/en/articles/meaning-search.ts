import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'meaning-search',
  category: 'search-and-filters',
  title: 'Search by meaning',
  summary: 'Find entries about an idea, even when they do not use your words, with AI.',
  route: '/journal',
  related: ['search-entries', 'filters', 'saved-searches', 'ai-overview'],
  sections: [
    {
      heading: 'Search for an idea',
      steps: [
        'In **Journaling** › **Journal**, press **Meaning** beside the search bar.',
        'Describe what you are looking for in **Search by meaning or idea...**, such as `days I felt proud of my work`.',
        'Press `Enter` or **Search by meaning**. The closest entries are listed, with how many entries were read.',
      ],
      paragraphs: [
        '**Keywords** takes you back to the usual search by words.',
      ],
    },
  ],
  tips: [
    'The filters still apply, so you can look for an idea within one tag, mood or life era.',
    'A saved search can keep a meaning search. It runs again each time you show it.',
  ],
  limits: [
    'Meaning search uses AI. **Meaning** only shows while AI is on for the server and for the diary you are in.',
    'With **All Diaries**, diaries whose AI is off are left out, and the result says so.',
    'Only your 100 newest entries are read. The result says when entries were left out.',
    'In a diary shared with you, the other members’ entries are searched too, but only with Thoughty’s own AI key: with an OpenRouter key of your own, only your entries are.',
  ],
};

export default article;
