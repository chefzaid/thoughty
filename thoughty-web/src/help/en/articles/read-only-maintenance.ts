import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-only-maintenance',
  category: 'troubleshooting',
  title: 'Thoughty is read-only right now',
  summary: 'During maintenance you can sign in and read everything, but nothing can be saved for a while. What you are writing stays where it is.',
  related: ['offline', 'error-messages', 'feature-turned-off', 'composer'],
  sections: [
    {
      heading: 'What you see',
      paragraphs: [
        'While whoever runs your server works on it, for example to upgrade its database, Thoughty becomes read-only for a while. A banner at the top of the app says “Thoughty is read-only for maintenance.”, sometimes with a few words from the team, such as when it should end.',
        'A save tried meanwhile says “Thoughty is read-only for maintenance right now, so nothing was saved. What you wrote is still here: try again once it ends.”',
      ],
    },
    {
      heading: 'What still works',
      paragraphs: [
        'You can sign in and out, read your journal, search it, unlock your locked diaries with your PIN and download your books and exports. Open pages keep updating as usual.',
      ],
    },
    {
      heading: 'What to do',
      steps: [
        'Keep what you were writing where it is: the composer keeps your text, title and tags after a refused save.',
        'Once the banner is gone, press **Save** again.',
      ],
      paragraphs: [
        'Emails and reminders that come due during maintenance are sent once it ends.',
      ],
    },
    {
      heading: 'Announcements',
      paragraphs: [
        'The team can also post a short announcement at the top of the app, for example to say when maintenance is planned. It shows in your language, or in English when it was not written in yours, else in another language it was written in. Press **Dismiss this announcement** to hide it: it stays hidden on every device until a new announcement is posted.',
      ],
    },
  ],
  limits: [
    'Only whoever runs your server can end maintenance.',
    'A new account cannot be created while Thoughty is read-only.',
  ],
};

export default article;
