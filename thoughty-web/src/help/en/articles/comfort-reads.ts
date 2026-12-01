import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comfort-reads',
  category: 'highlights-and-memories',
  title: 'Gentle rereads on hard days',
  summary: 'After a very low mood, Thoughty can offer a few of your own favorite or grateful pages to reread.',
  route: '/journal',
  related: ['moods', 'read-like-a-book', 'highlights'],
  sections: [
    {
      heading: 'What you see',
      paragraphs: [
        'When you save an entry from the composer with the mood **Very low**, a calm card may appear below the composer: **A few pages you once held close**. It offers up to three entries starred as favorites or tagged `gratitude`, picked at random: your own, and those of the diaries shared with you, which show who wrote them.',
      ],
      steps: [
        'Click one to read it in the reader. **Next** turns to the others offered.',
        'Or press **Not now** to put the card away.',
      ],
      screenshot: {
        id: 'comfort-reads-card',
        alt: 'The card A few pages you once held close, with three earlier entries to reread, each with its date, title and first words, and a Not now button.',
        caption: 'Three of your own pages, offered after a hard day.',
      },
    },
    {
      heading: 'Turn it off',
      steps: [
        'Open **Profile** › **Appearance**.',
        'Turn off **Gentle rereads on hard days**.',
        'Press **Save Changes**.',
      ],
    },
  ],
  tips: [
    'The card never offers the entry you just wrote, a sealed time capsule or an entry in the recycle bin.',
  ],
  limits: [
    'It is offered at most once a day on each browser, and only when you have favorite or gratitude entries.',
    'It gives no advice. If you are struggling, the **Contact Us** page lists crisis lines under **In a crisis**.',
  ],
};

export default article;
