import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-eras',
  category: 'highlights-and-memories',
  title: 'Name the eras of your life',
  summary: 'Name the periods of your life, such as University or The Paris years, then read and filter by them.',
  route: '/profile#life-eras',
  related: ['filters', 'read-like-a-book', 'saved-searches', 'memoir', 'life-timeline'],
  sections: [
    {
      heading: 'Add an era',
      steps: [
        'Open **Profile** and go to **Life eras**.',
        'Under **Add a life era**, type a **Name** and pick a **Start date**.',
        'Pick an **End date**, or leave it empty while the era is still going on.',
        'If you like, add an **Emoji**, tick **Give it a colour**, and write a **Note**.',
        'Press **Add era**.',
      ],
      screenshot: {
        id: 'life-eras-profile',
        alt: 'The Life eras section of the profile with three eras, University, The Lyon years and The garden years, each with its dates and edit and delete buttons, and below them the Add a life era form.',
        caption: 'Three eras. The last one is still going on.',
      },
    },
    {
      heading: 'Use your eras',
      paragraphs: [
        'In the journal, the **Life era** menu of the filters shows only the entries from an era, in the list and the calendar. Combined with **Read**, it lets you reread a whole period of your life like a book.',
        'Eras can overlap: a trip can sit inside the years in a city.',
      ],
    },
    {
      heading: 'Change or delete one',
      paragraphs: [
        'Press the pencil beside an era to change it, then **Save changes**. Press the bin to delete it, after you confirm. Your entries stay as they are, and saved searches filtered by it then show every date.',
      ],
    },
  ],
  tips: [
    'Books can have one chapter per era, and memoir answers can be placed in an era.',
  ],
  limits: [
    'You can name up to 100 eras.',
  ],
};

export default article;
