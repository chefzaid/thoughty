import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-reminder-email',
  category: 'notifications-and-emails',
  title: 'Get a reminder to write',
  summary: 'A short email at the hour you choose on the days you have not written yet, for your journal or for one diary.',
  route: '/profile',
  related: ['email-choices', 'quiet-mode', 'diaries', 'unsubscribe'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** and find **Writing reminder by email**.',
        'Turn on **Remind me to write by email**.',
        'Choose the **Delivery time** (8:00 PM unless you change it), the **Time zone** and the **Diary**, or **All diaries**.',
      ],
      paragraphs: [
        'On each day without an entry in that diary (or in any diary), the email arrives at that hour. It says how many days in a row an entry today would keep going, and its link opens the composer on that diary.',
      ],
    },
    {
      heading: 'A reminder for one diary',
      steps: [
        'In **Manage Diaries**, edit the diary.',
        'Under **Writing reminder**, pick an hour instead of **As in Profile**, and save.',
      ],
      paragraphs: [
        'That diary then has its own reminder, on each day without an entry in it, even if the one in your profile is off. It uses your profile reminder’s time zone.',
      ],
    },
  ],
  tips: [
    'In quiet mode, the email leaves out the count of days.',
  ],
  limits: [
    'The email holds nothing from your journal: no title, no text.',
    'Entries in the recycle bin do not count as writing.',
    'Its link to stop the reminders stops them all, the profile’s and every diary’s.',
  ],
};

export default article;
