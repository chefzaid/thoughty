import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'highlights',
  category: 'highlights-and-memories',
  title: 'What Highlights shows you',
  summary: 'One place for what is worth rereading today: opened time capsules, birthdays, reminders, your week and old entries.',
  route: '/journal',
  related: ['on-this-day', 'time-capsules', 'reread-reminders', 'read-like-a-book'],
  sections: [
    {
      heading: 'Open Highlights',
      steps: [
        'In **Journaling** › **Journal**, press **Highlights** in the journal’s tools.',
        'Click any entry in it to open that entry in your journal.',
        'Press **Close** or `Esc` to go back.',
      ],
      screenshot: {
        id: 'highlights-dialog',
        alt: 'The Highlights dialog with a time capsule opened, written a year ago, then Sam’s birthday with the latest entry about Sam, then an entry under You asked to reread this with its Done rereading button.',
        caption: 'Highlights on a busy day: a capsule just opened, a birthday and an entry to reread.',
      },
    },
    {
      heading: 'What is in it, in order',
      steps: [
        '**Time capsules opened**: your capsules that opened in the last seven days.',
        '**Birthdays and anniversaries**: the people whose day it is, with the latest entry about them.',
        '**Time to reach out**: the people you wanted to keep in touch with. **Contacted today** takes them off the list.',
        '**You asked to reread this**: the entries whose reread day has come. **Done rereading** takes one off.',
        '**Your week**: **Reflect on my week** asks AI for the themes of your last seven days and a question for the week ahead.',
        '**Random Thought**: an entry picked for you. **Randomize** picks another.',
        '**On This Day**: what you wrote on this day in earlier years.',
      ],
    },
  ],
  tips: [
    'Highlights follows the diary you are in. Pick **All Diaries** to see everything.',
    'The **Random Thought** and **On This Day** include the entries of the diaries shared with you, each showing who wrote it; clicking one opens it in its shared diary.',
    'Birthdays and reminders to reach out come from **Social** › **People**, where you set them for each person.',
  ],
  limits: [
    'Each part only shows when it has something. Sealed time capsules never appear.',
    '**Your week** uses AI, so it only shows while AI is on.',
    'Days go by your own clock, so the date is right wherever you are.',
  ],
};

export default article;
