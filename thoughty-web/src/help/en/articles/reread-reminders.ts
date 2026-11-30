import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reread-reminders',
  category: 'highlights-and-memories',
  title: 'Remind yourself to reread an entry',
  summary: 'Pick a day, and the entry waits for you in Highlights until you have reread it.',
  route: '/journal',
  related: ['highlights', 'time-capsules', 'read-like-a-book'],
  sections: [
    {
      heading: 'Set a reminder',
      steps: [
        'On the entry, press **More actions**, then **Remind me to reread…**.',
        'Pick **In a week**, **In a month** or **In a year**, or any day in **Day to reread it**.',
        'Press **Remind me**. The entry now shows the day you chose, with a button to remove the reminder.',
      ],
      screenshot: {
        id: 'reread-reminder-dialog',
        alt: 'The Remind me to reread dialog for the entry Walk by the river, with In a month picked, the day a month from today, and the Cancel and Remind me buttons.',
        caption: 'A reminder to reread an entry in a month.',
      },
    },
    {
      heading: 'On the day',
      paragraphs: [
        'From that day, **Highlights** shows the entry under **You asked to reread this**, with the day you asked for. It stays there until you press **Done rereading**, so a reminder never slips by while you are away.',
      ],
    },
  ],
  tips: [
    'An entry has one reminder. Setting another day replaces it.',
  ],
  limits: [
    'The day can be from tomorrow up to 50 years ahead.',
    'Sealed time capsules cannot get a reminder.',
    'Highlights lists up to 10 entries to reread, the longest waiting first.',
  ],
};

export default article;
