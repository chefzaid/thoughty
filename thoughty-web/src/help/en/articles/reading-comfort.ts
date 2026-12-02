import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-comfort',
  category: 'privacy-and-account',
  title: 'Make your entries easier to read',
  summary: 'Choose the font, its size and color, the room between lines and letters, high contrast and the voice that reads aloud.',
  route: '/profile',
  related: ['language-and-theme', 'entry-actions', 'focus-mode', 'read-like-a-book', 'your-profile'],
  sections: [
    {
      heading: 'Font and spacing',
      steps: [
        'Open **Profile** › **Appearance**.',
        'Pick a **Font style**: **System UI**, **Classic serif**, **Modern sans**, **Monospace**, or **Easy to read (Atkinson Hyperlegible)**, a typeface made to tell similar letters apart.',
        'Set the **Font size** with its slider, and a **Font color** if you like.',
        'Give your entries more room with **Line spacing** (**Normal**, **Relaxed**, **Loose**) and **Letter spacing** (**Normal**, **Wide**, **Wider**).',
        'Check the **Preview** under them, then press **Save Changes**.',
      ],
      screenshot: {
        id: 'reading-comfort',
        alt: 'The Appearance section with Easy to read (Atkinson Hyperlegible) chosen as the font style, the font size slider, Relaxed line spacing and Wide letter spacing, the font color, and the Preview of a sample entry in those settings.',
        caption: 'The preview shows your choices together before you save.',
      },
      paragraphs: [
        'The font applies to the whole app. The spacing applies wherever entries are read or written: the composer and the editor, the journal, focus mode, the reader and printing.',
      ],
    },
    {
      heading: 'High contrast',
      paragraphs: [
        'Turn on **High contrast** in the same section for stronger outlines and contrast across the app, then press **Save Changes**.',
      ],
    },
    {
      heading: 'Reading aloud',
      paragraphs: [
        '**Listen** on an entry reads it with your browser’s voice. Choose the **Voice for read aloud** and try it with **Preview voice**, and turn **Read dates aloud** on or off to hear each entry’s date first.',
      ],
    },
  ],
  tips: [
    'Your settings follow you to every device.',
    'The theme and the language are in the same section: see Choose the language and theme.',
  ],
  limits: [
    '**Normal** spacing keeps each view as it was: the reader and focus mode already have more open lines.',
    'The voices offered depend on your browser and system.',
  ],
};

export default article;
