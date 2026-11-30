import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entries-about-someone',
  category: 'search-and-filters',
  title: 'Find the entries about someone',
  summary: 'Mention people with @ and their name, then see every entry about them in one place.',
  route: '/people',
  related: ['filters', 'highlights', 'search-entries', 'book-sources'],
  sections: [
    {
      heading: 'Mention someone',
      steps: [
        'In an entry, type `@` and the start of a name. Thoughty lists the people you already mention, the most mentioned first.',
        'Pick one with the arrow keys and `Enter`, or keep typing a new name, such as `@Marie`.',
        'Save the entry. Anyone new it mentions is added to your people.',
      ],
    },
    {
      heading: 'See every entry about them',
      steps: [
        'In the journal, click a mention to open the person view: every entry that mentions them, in all your diaries.',
        'Or pick them in the **Person** menu of the filters, to combine with a tag, a mood or a date.',
        '**Show all entries** takes you back to your whole journal.',
      ],
      paragraphs: [
        '**Social** › **People** lists everyone you mention, how many entries mention them and when you last did. There you can rename them, keep notes, add their birthday, and see how often you mention them month by month.',
      ],
    },
  ],
  tips: [
    '`@marie` and `@Marie` are the same person.',
    'Write `\\@name` to keep an @ as plain text.',
  ],
  limits: [
    'People are your private notes. They are never linked to anyone’s account, and in the public feed a mention is just text.',
    'You can have up to 1,000 people.',
  ],
};

export default article;
