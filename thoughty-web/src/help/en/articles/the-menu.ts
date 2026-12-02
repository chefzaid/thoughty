import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'the-menu',
  category: 'getting-started',
  title: 'Find your way around the menu',
  summary: 'The bar at the top of every page: four groups of pages, and your tools on the right.',
  route: '/journal',
  related: ['first-entry', 'diaries', 'recycle-bin', 'stats-overview', 'privacy-blur', 'the-bell', 'quick-capture', 'open-tasks', 'your-profile'],
  sections: [
    {
      heading: 'The four groups',
      paragraphs: [
        'Each group is a button. Press it to open a short list of pages, then pick one. The group of the page you are on is highlighted.',
        'The admins of your server have a fifth group, **Admin**, with the moderation, AI and app settings pages.',
      ],
      steps: [
        '**Journaling**: **Journal**, **Memoir** and **Tasks** (the open tasks of your entries).',
        '**Social**: **Feed**, **Messages** and **People**.',
        '**Insights**: **Stats** and **Year in review**.',
        '**Data**: **Manage Diaries**, **Tags**, **Import/Export** and the **Recycle bin**.',
      ],
      screenshot: {
        id: 'menu-data-group',
        alt: 'The top menu with the Data group open, listing Manage Diaries, Tags, Import/Export and Recycle bin.',
        caption: 'The Data group open. The same panel opens under each group.',
      },
    },
    {
      heading: 'The buttons on the right',
      paragraphs: [
        'From left to right: **Notifications** (the bell), **Quick capture** (the lightning, for a quick private note), **Blur entry text** (the eye, for when someone walks by), the help center (the question mark), your **Profile** with your picture and name, and **Logout**.',
        'The **Thoughty** logo always takes you back to your journal.',
      ],
    },
    {
      heading: 'Using the keyboard',
      paragraphs: [
        'Press `Tab` to reach a group, then `Enter` to open it. `Esc` closes the panel and puts you back on its button.',
        'Some shortcuts work from any page: `Ctrl+Shift+Space` opens quick capture and `Ctrl+Shift+E` blurs or shows entry text (`Cmd` instead of `Ctrl` on a Mac).',
      ],
    },
  ],
  tips: [
    'On a narrow screen the groups move to a second row, two by two on a phone, and a panel opens across the whole menu.',
  ],
  limits: [
    '**Feed** and **Messages** are not shown while public sharing is turned off on your server.',
  ],
};

export default article;
