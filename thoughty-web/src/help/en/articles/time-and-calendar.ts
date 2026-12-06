import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-and-calendar',
  category: 'privacy-and-account',
  title: 'Set your time zone and the first day of the week',
  summary: 'Your day and your weeks follow this device unless you choose a time zone and a first day yourself. The journal’s today, Life tracking’s weeks and check-in, writing goals and every reminder follow them.',
  route: '/profile',
  related: ['language-and-theme', 'life-tracking', 'email-choices', 'calendar-view', 'writing-goals'],
  sections: [
    {
      heading: 'What they change',
      paragraphs: [
        'Your **Time zone** decides when your day starts and ends: the date a new entry takes, the check-in’s periods, your writing goals and streaks, and the hour every reminder and email arrives at.',
        'The first day of the week decides how weeks are cut: Life tracking’s weekly grids and check-in, weekly writing goals, the calendar view and the weekdays in Stats.',
      ],
    },
    {
      heading: 'Choose them',
      steps: [
        'Open **Profile** › **Time and calendar**.',
        'Keep **This device’s time zone**, or pick **Another time zone** and type a city or region in **Search time zones**, such as Tokyo, then pick it from the list.',
        'In **Week starts on**, keep this device’s first day, or choose Monday, Sunday or Saturday.',
        'Press **Save time and calendar**.',
      ],
      screenshot: {
        id: 'time-and-calendar',
        alt: 'The Time and calendar section of the profile: Another time zone chosen with Asia/Tokyo typed in Search time zones, Week starts on set to Sunday, and the zone and week start in use, above Save time and calendar.',
        caption: 'Until you choose, both follow the device you are on.',
      },
    },
    {
      heading: 'When you change the first day of the week',
      paragraphs: [
        'Each weekly Life tracking value, and the notes on it, moves to the new week that shares most of its days. Nothing is lost: choosing the first day you had before brings every value back to its week.',
      ],
    },
  ],
  tips: [
    'Following the device suits travel: your day follows the clock of the device you write on.',
    'The reminders’ sections no longer have a time zone of their own. Each says which one it follows.',
  ],
  limits: [
    'When the browser cannot tell, Thoughty uses Europe/Paris and weeks from Monday.',
    'A time capsule keeps the time zone it was sealed in, so it opens when you planned.',
  ],
};

export default article;
