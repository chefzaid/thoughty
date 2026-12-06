import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-reminder-email',
  category: 'notifications-and-emails',
  title: 'Get a reminder to write',
  summary: 'A short email or a notification on your devices at the hour you choose, on the days you have not written yet, for your journal or for one diary.',
  route: '/profile',
  related: ['email-choices', 'install-thoughty', 'quiet-mode', 'diaries', 'unsubscribe'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** and find **Writing reminder by email**.',
        'Turn on **Remind me to write by email**.',
        'Choose the **Delivery time** (8:00 PM unless you change it), and the **Diary**, or **All diaries**. The hour is in your time zone, set in **Profile** › **Time and calendar**.',
      ],
      paragraphs: [
        'On each day without an entry in that diary (or in any diary), the email arrives at that hour. It says how many days in a row an entry today would keep going, and its link opens the composer on that diary.',
      ],
    },
    {
      heading: 'On your phone or computer',
      steps: [
        'On the device, open **Profile** and find **Writing reminder on your devices**.',
        'Turn on **Writing reminder on this device**, and allow notifications when the browser asks.',
      ],
      paragraphs: [
        'The reminder then comes to that device as a notification, on the same days, at the same hour and for the same diary as the email, whether the email is on or not. Pressing it opens the composer on that diary. Turn it on in each browser you want it in: they are listed under **Devices with the reminder**, with when each was added, and **Remove** stops it on any of them.',
      ],
      screenshot: {
        id: 'writing-reminder-device',
        alt: 'The Writing reminder on your devices section in Profile: Writing reminder on this device is on, and Devices with the reminder lists Safari on iOS, added May 2, 2026, and Chrome on Linux, marked This device, each with a Remove button.',
        caption: 'The reminder on this device, and every device that has it.',
      },
    },
    {
      heading: 'A reminder for one diary',
      steps: [
        'In **Manage Diaries**, edit the diary.',
        'Under **Writing reminder**, pick an hour instead of **As in Profile**, and save.',
      ],
      paragraphs: [
        'That diary then has its own reminder, on each day without an entry in it, even if the one in your profile is off. It uses your time zone, as every reminder does, and comes to your devices with the reminder too.',
      ],
    },
  ],
  tips: [
    'In quiet mode, the email and the notification leave out the count of days.',
    'On iPhone and iPad, notifications need Thoughty installed on the Home Screen: turn the reminder on from the installed app.',
  ],
  limits: [
    'The email and the notification hold nothing from your journal: no title, no text. The notification goes through your browser’s push service (Google, Mozilla, Microsoft or Apple), encrypted for your device.',
    'Entries in the recycle bin do not count as writing.',
    'The email’s link to stop the reminders stops every email, the profile’s and every diary’s; notifications stop only from **Writing reminder on this device** or **Remove**.',
    'Signing out leaves the reminder on that device: turn it off there first, or remove the device from another one.',
  ],
};

export default article;
