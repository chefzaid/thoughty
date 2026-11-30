import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-capsules',
  category: 'highlights-and-memories',
  title: 'Write to your future self with a time capsule',
  summary: 'Seal an entry until a day you choose. It stays hidden, even from you, until it opens.',
  route: '/journal',
  related: ['highlights', 'composer', 'reread-reminders'],
  sections: [
    {
      heading: 'Seal an entry',
      steps: [
        'Write a new entry in the composer, with its text and a tag.',
        'Tick **Seal as a time capsule** under the text.',
        'Choose the day it **Opens on**, a year from today unless you change it, and the hour it **Opens at**.',
        'Press **Save**.',
      ],
      screenshot: {
        id: 'time-capsule-composer',
        alt: 'The Seal as a time capsule box ticked, with Opens on set to a year from today, Opens at set to 09:00, and the note that the entry stays hidden and private until then.',
        caption: 'Sealing an entry for a year. It opens at 9:00 in your time zone.',
      },
    },
    {
      heading: 'While it is sealed',
      paragraphs: [
        'Your journal shows a card with the day and hour it opens. Its title, text, tags, mood and files stay hidden, even from you, and search, filters, Highlights and books leave it out.',
      ],
      screenshot: {
        id: 'time-capsule-sealed-card',
        alt: 'A sealed time capsule in the journal: Time capsule, Personal, Sealed until May 11, 2027 at 9:00 AM, with the Open early and Delete buttons.',
        caption: 'A sealed capsule keeps only its opening day in view.',
      },
    },
    {
      heading: 'When it opens',
      paragraphs: [
        'On the day, at that hour, the capsule opens and is emailed to you once. For seven days, Highlights shows it first, under **Time capsules opened**, with the day you sealed it.',
        'Cannot wait? **Open early** on the card opens it at once, after you confirm with **Open now**. No email is sent then.',
      ],
    },
  ],
  tips: [
    '**Choose a template** › **Letter to my future self** starts a letter and ticks the seal for you, a year ahead.',
  ],
  limits: [
    'The day can be from tomorrow up to 50 years ahead.',
    'A capsule stays private and cannot be edited while it is sealed.',
    'A capsule in the recycle bin stays sealed, and opens once you restore it.',
  ],
};

export default article;
