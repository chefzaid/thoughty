import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'install-thoughty',
  category: 'notifications-and-emails',
  title: 'Install Thoughty on your phone or computer',
  summary: 'Add Thoughty to your home screen like an app, share into it from other apps, and know what it does not do yet.',
  route: '/journal',
  related: ['offline', 'attachments', 'email-choices', 'the-bell'],
  sections: [
    {
      heading: 'Install it',
      steps: [
        'Open Thoughty in your browser and sign in.',
        'In the browser’s menu, choose Install app or Add to Home screen (the words depend on the browser).',
        'Thoughty opens from its own icon, in a window of its own.',
      ],
    },
    {
      heading: 'Share into Thoughty',
      paragraphs: [
        'Once installed, on browsers that support it (such as Chrome on Android), Thoughty appears in your phone’s share sheet. Share a page, a link, some text, photos or files from another app: the composer opens with them as a private entry for today, and asks before replacing a draft.',
      ],
    },
    {
      heading: 'Without a connection',
      paragraphs: [
        'Once opened online on a device, Thoughty opens without a connection too, and keeps your draft on the device until it can be saved.',
      ],
    },
  ],
  limits: [
    'There are no phone notifications yet: the bell is only in the app, and reminders come by email if you turn them on.',
    'Safari on iPhone does not offer Thoughty in its share sheet.',
  ],
};

export default article;
