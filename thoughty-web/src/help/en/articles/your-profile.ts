import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'your-profile',
  category: 'privacy-and-account',
  title: 'Your name, picture and profile',
  summary: 'Set your name and picture, and the personal details only you see, at the top of your profile.',
  route: '/profile',
  related: ['verify-email', 'language-and-theme', 'reading-comfort', 'leaderboard', 'download-your-data'],
  sections: [
    {
      heading: 'Your picture',
      steps: [
        'Open **Profile** (your picture and name, at the right of the menu).',
        'Press **Change profile picture** on the round picture at the top.',
        'Choose an image (up to 5 MB), then drag it and use **Zoom** to frame it in the circle.',
        'Press **Save** in the dialog, then **Save Changes** at the bottom of the page.',
      ],
      paragraphs: [
        'Your picture shows in the menu, beside your name in the feed, and on your entries in a diary you share with other writers. Without one, the first letter of your name stands in.',
      ],
    },
    {
      heading: 'Your personal information',
      steps: [
        'Under **Personal Information**, fill in what you like: your **Full Name**, a short **Bio**, your **Birthday** and your **Gender**. All of them are optional.',
        'Press **Save Changes** at the bottom of the page.',
      ],
      screenshot: {
        id: 'profile-personal',
        alt: 'The top of the Profile page: Robin’s round picture, still the first letter of the name, with @robin, the Verified badge and Member since 2026, then the Personal Information section with the Full Name, Bio, Email, Birthday and Gender fields, the birthday still empty.',
        caption: 'Your picture and the details at the top of your profile.',
      },
      paragraphs: [
        'Your full name shows at the top of your profile and in the menu. In the feed and in messages, other writers see your username.',
      ],
    },
    {
      heading: 'Your email address',
      paragraphs: [
        'The **Email** field shows the address of your account, and cannot be changed there. A **Verified** badge beside your name means it is confirmed.',
      ],
    },
  ],
  tips: [
    '“Member since”, under your name, gives the year of your first entry.',
    'Every other setting of the profile, from **Appearance** to **AI Configuration**, has its own article.',
  ],
  limits: [
    'Your bio, birthday and gender are kept with your settings and shown to no one else. They are in your data download.',
    'Your picture, name and details are kept only once you press **Save Changes**.',
  ],
};

export default article;
