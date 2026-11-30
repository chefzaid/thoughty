import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-calendar',
  category: 'import-and-export',
  title: 'Import your calendar',
  summary: 'See the events of each day beside your writing, as a reminder of what happened.',
  route: '/import-export?section=import',
  related: ['composer', 'calendar-view', 'import-files'],
  sections: [
    {
      heading: 'Import a calendar file',
      steps: [
        'Export your calendar as an `.ics` file from Google Calendar, Apple Calendar or Outlook.',
        'Open **Data** › **Import/Export** and press **Import**.',
        'Under **Calendar**, press **Choose a calendar file (.ics)**. Thoughty says how many events it imported.',
      ],
    },
    {
      heading: 'See your events',
      paragraphs: [
        'The composer lists **On your calendar** the events of the day you are writing about. **Write about it** beside one adds a question about it to your entry.',
        'The journal shows the same events under each day’s date, three at a time.',
      ],
    },
  ],
  tips: [
    'Importing the same file again updates its events. Repeating events show on each day they fall on.',
    '**Remove imported events** removes them all, after you confirm. Your entries stay as they are.',
  ],
  limits: [
    'A file can be up to 5 MB, and you can keep up to 10,000 events.',
    'Events that repeat within a day, or by week number, cannot be read and are left out; Thoughty says how many.',
  ],
};

export default article;
