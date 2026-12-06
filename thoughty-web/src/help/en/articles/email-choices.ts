import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-choices',
  category: 'notifications-and-emails',
  title: 'Choose the emails you get',
  summary: 'The emails Thoughty always sends about your account, the ones you can turn on, and when each one arrives.',
  route: '/profile',
  related: ['writing-reminder-email', 'monthly-recap-email', 'on-this-day', 'unsubscribe', 'email-not-arriving'],
  sections: [
    {
      heading: 'Emails about your account',
      paragraphs: [
        'These come when you need them: the link to finish signing up or to verify an address, a password reset link, a two-factor code, the confirmation that your account was deleted, and a notice when your account signs in from a new browser. Only the last one can be turned off, with **Email me about a sign-in from a new browser** in **Profile** › **Privacy**.',
      ],
    },
    {
      heading: 'Emails you choose',
      paragraphs: [
        'Each of these is off until you turn it on. The first four have a section each in **Profile**:',
      ],
      steps: [
        '**On this day by email**: on days you wrote in earlier years, those entries, each with its title and first lines.',
        '**Monthly recap by email**: on the 1st, a few numbers and a memory about the month just ended.',
        '**Year in review by email**: on January 1, the year just ended in numbers, tags and moods.',
        '**Writing reminder by email**: on each day you have not written yet, a short nudge.',
        'The memoir’s weekly question: **Email me each week’s question**, in **Memoir settings**.',
      ],
    },
    {
      heading: 'Set the hour and the diary',
      steps: [
        'Turn the email on with its switch, such as **Remind me to write by email**.',
        'Choose the **Delivery time**. It is an hour of your time zone, set in **Profile** › **Time and calendar**.',
        'Choose the **Diary** it reads, or **All diaries**. Each change is saved at once.',
      ],
      screenshot: {
        id: 'email-settings',
        alt: 'The Writing reminder by email section, turned on, with the Delivery time 8:00 PM in the time zone Europe/Paris, the Diary All diaries, the next possible reminder on Thursday, May 14, 2026 at 8:00 PM, and what the email holds.',
        caption: 'Each email says when it can come next, and what it holds.',
      },
    },
  ],
  tips: [
    'The emails are written in the language of **Profile** › **Appearance**.',
    'The four emails of **Profile** each have a link to stop them in one click. The memoir’s question is stopped in **Memoir settings**.',
  ],
  limits: [
    'They go only to a verified address. Until then, and on a server that cannot send email, the section says “We can’t email you yet: your email address must be verified and this server must be able to send email.”',
    'A day, month or year with nothing to tell sends nothing.',
  ],
};

export default article;
