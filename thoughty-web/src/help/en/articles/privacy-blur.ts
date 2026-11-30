import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'privacy-blur',
  category: 'privacy-and-account',
  title: 'Blur entry text when someone is nearby',
  summary: 'Blur every entry text on screen at once with one button or a shortcut, and show it again just as fast.',
  route: '/journal',
  related: ['pin-lock', 'the-menu', 'focus-mode', 'sign-in'],
  sections: [
    {
      heading: 'Blur and show',
      steps: [
        'Press the eye button beside your profile in the menu (**Blur entry text**), or `Ctrl+Shift+E` (`Cmd+Shift+E` on a Mac) from any page, even while typing.',
        'Press it again to show the text.',
      ],
      screenshot: {
        id: 'privacy-blur',
        alt: 'An entry card with its time, mood, tag and title readable and its text blurred.',
        caption: 'Titles, dates and tags stay readable; the text is blurred.',
      },
    },
    {
      heading: 'What it covers',
      paragraphs: [
        'Every entry text on screen: the journal and search results, Highlights, the reader, Stats’ words used most, the feed, the recycle bin, the AI chat and summaries, the book’s preview, and the fields you write in, where only the letters blur.',
      ],
    },
  ],
  tips: [
    'It starts off each time you open Thoughty, and stays on as you move from page to page.',
    'With locked entries, showing the text again asks for your PIN.',
  ],
  limits: [
    'It hides text from people looking at your screen only: printing is never blurred, and screen readers still read the text.',
  ],
};

export default article;
