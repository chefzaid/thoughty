import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'account-activity',
  category: 'privacy-and-account',
  title: 'Check your account activity',
  summary: 'See the past year’s sign-ins and security changes, and get an email when a new browser signs in.',
  route: '/profile',
  related: ['active-sessions', 'change-password', 'two-factor', 'download-your-data'],
  sections: [
    {
      heading: 'What it lists',
      paragraphs: [
        'In **Profile**, **Account activity** comes under the active sessions. Newest first and 50 at a time (**Show older activity** for more), it lists the past year’s sign-ins, refused sign-ins (a wrong password or code), sign-outs, other sessions signed out, password changes and resets, two-factor and PIN changes, data downloads, journal exports, private share links made or revoked, and access tokens created or revoked.',
        'Each line says when it happened and from which browser and system, such as “Firefox on Windows”. No IP address is kept.',
      ],
    },
    {
      heading: 'Get an email about a new browser',
      paragraphs: [
        '**Email me about a sign-in from a new browser** is on unless you turn it off. When your account signs in from a browser and system it has not used in the past year, an email says which and when, with a link to your profile. It never holds anything you wrote.',
      ],
    },
  ],
  tips: [
    'Something you do not recognize? Change your password and press **Sign out other sessions**.',
  ],
  limits: [
    'Activity older than a year is deleted.',
    'The new-browser email goes to your account’s address; it does not come for your very first sign-in.',
  ],
};

export default article;
