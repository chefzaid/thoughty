import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'offline',
  category: 'troubleshooting',
  title: 'Thoughty says you are offline, or can’t be reached',
  summary: 'Keep writing without a connection, and what happens to your draft and your session when Thoughty answers again.',
  route: '/journal',
  related: ['composer', 'install-thoughty', 'cant-sign-in', 'live-updates'],
  sections: [
    {
      heading: '“You’re offline”',
      paragraphs: [
        'This notice shows under the menu when your device loses its connection, or when Thoughty could not be reached as it opened (no connection, or the server down). You can keep writing: the composer keeps your draft on this device and says “Offline — saved on this device”.',
        'Your entries, diaries and the rest wait for the connection, and **Save** needs it.',
      ],
      screenshot: {
        id: 'offline-notice',
        alt: 'The notice You’re offline, You can keep writing: your draft stays on this device and is saved once Thoughty can be reached again, above the composer with a draft and the line Offline — saved on this device.',
        caption: 'Offline, the draft is kept on this device.',
      },
    },
    {
      heading: 'When the connection is back',
      paragraphs: [
        'As soon as Thoughty answers, your session is checked, the draft is sent and everything is read again, on its own. If another device changed the draft meanwhile, the composer asks which version to keep.',
        'If your session ended in the meantime (you signed out elsewhere, or it expired), the sign-in page comes back, and the draft stays on the device for when you sign in.',
      ],
    },
    {
      heading: '“Thoughty can’t be reached right now”',
      paragraphs: [
        'This page shows when you are still signed in but Thoughty did not answer and this device has not opened your journal before. Your journal opens as soon as Thoughty answers: it tries again on its own, and **Try again** tries at once. **Logout** signs you out.',
      ],
    },
  ],
  tips: [
    'Signing out while offline signs you out at once, and the server is told on the next load.',
  ],
  limits: [
    'Thoughty opens offline only on a browser where it was opened online before, with you signed in.',
    'Photos and files shared to Thoughty offline are not kept on the device: leave the tab open until you can save.',
  ],
};

export default article;
