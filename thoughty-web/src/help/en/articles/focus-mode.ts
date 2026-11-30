import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'focus-mode',
  category: 'writing',
  title: 'Write in focus mode',
  summary: 'A full-screen editor with nothing else around, a word count and an optional timer.',
  route: '/journal',
  related: ['composer', 'dictation', 'first-entry'],
  sections: [
    {
      heading: 'Open and leave focus mode',
      steps: [
        'In the composer, press **Write in focus mode** (the square with four corners), or press `Ctrl+Shift+F`.',
        'Write. The line you are on stays in the middle of the screen.',
        'Press **Done**, `Esc` or `Ctrl+Shift+F` to go back. Your text stays in the composer, ready to save.',
      ],
      screenshot: {
        id: 'focus-mode',
        alt: 'Focus mode: a large writing area with the entry text, and a slim bar at the top with the word count, the session goal and the timed sprint menu.',
        caption: 'Focus mode, with the word count and the sprint timer at the top.',
      },
    },
    {
      heading: 'Set a goal or a timer',
      steps: [
        '**Session goal in words**: type a number to see your progress toward it.',
        '**Timed sprint**: choose 5, 10 or 15 minutes. A quiet countdown runs next to the word count.',
      ],
      paragraphs: [
        'When the time is up, a calm note shows how many words you wrote, with **Keep going** and **Stop here**. There is no sound and no notification.',
      ],
    },
  ],
  tips: [
    'Focus mode also opens from the entry editor, to rewrite an entry without distraction.',
    'The browser remembers the sprint length you chose. **Off** forgets it.',
  ],
  limits: [
    'With quiet mode on (**Profile** › **Appearance**), the word count and the goal are hidden. The timer stays.',
  ],
};

export default article;
