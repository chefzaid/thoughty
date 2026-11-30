import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'get-inspired',
  category: 'ai',
  title: 'Get a question to write about',
  summary: 'When the page is blank, ask AI for one reflective question drawn from the tags you use.',
  route: '/journal',
  related: ['first-entry', 'composer', 'ai-overview', 'auto-tag'],
  sections: [
    {
      heading: 'Ask for a question',
      steps: [
        'In the composer, press **Get Inspired**.',
        'A question appears under **A question for you**.',
        'Press **Write about this** to add it to your entry, or the arrows beside the title to **Ask another question**.',
      ],
      screenshot: {
        id: 'get-inspired-question',
        alt: 'The composer with the Rephrase, Draw a card, Get Inspired and Auto Tag buttons, and a panel titled A question for you asking what small thing made the morning feel unhurried, with a Write about this button.',
        caption: 'A question from Get Inspired, over the composer.',
      },
    },
    {
      heading: 'What it reads',
      paragraphs: [
        'The question is built from the names of your tags and how often you used them in your 200 newest entries. No entry text is sent.',
      ],
    },
  ],
  tips: [
    '**Draw a card**, beside it, gives a writing prompt from a deck without any AI.',
  ],
  limits: [
    'It needs a few tagged entries to work from.',
    '**Get Inspired** is not offered in a diary whose **AI** is **Off** or **Ask each time**. In a diary on **My own model only**, your own model writes the question from that diary’s tags.',
  ],
};

export default article;
