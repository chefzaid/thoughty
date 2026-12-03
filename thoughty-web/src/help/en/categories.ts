import type { HelpCategory, HelpCategoryId } from '../types.ts';

/** Each topic's title, line and page text, in English. */
const categories: Record<HelpCategoryId, HelpCategory> = {
  'getting-started': {
    title: 'Getting started',
    summary: 'Create your account, find your way around and write your first entry.',
    intro: [
      'Thoughty is a private journal. Everything you write is private unless you choose to share it.',
      'These articles take you from signing up to your first saved entry.',
    ],
  },
  writing: {
    title: 'Writing and the journal',
    summary: 'The composer and its templates, quick notes, Markdown and tasks, files, places, links between entries, editing and the recycle bin.',
    intro: [
      'You write in the composer at the top of **Journaling** › **Journal**, and your entries are listed below it, newest first.',
      'Each entry has a date, a text and at least one tag, and can have a title, a time, a mood, feelings and files.',
      'Each entry’s buttons star, pin, archive or read it aloud, and **Select** above the list works on many entries at once.',
    ],
  },
  'diaries-and-tags': {
    title: 'Diaries and tags',
    summary: 'Separate diaries for each part of your life, and tags to find things again.',
    intro: [
      'Diaries keep different streams of writing apart, such as personal, travel or work. Tags describe what an entry is about, across all your diaries.',
      'You manage both under **Data**: **Manage Diaries** and **Tags**.',
    ],
  },
  'search-and-filters': {
    title: 'Search and filters',
    summary: 'Find any entry by its words, tags, date, mood, people or a period of your life.',
    intro: [
      'The bar above the journal list searches your titles, text and tags. It ignores accents and matches other forms of a word. Use `"exact phrases"`, `-word` to leave a word out, and `OR`.',
      'The filters next to it (tags, date, mood, favorites, archived entries, life eras and people) all combine. **Saved searches** keeps a combination under a name, and **List** / **Calendar** shows the result as a list or a month grid.',
      '**Meaning** finds entries by idea rather than by word, with AI.',
    ],
  },
  'highlights-and-memories': {
    title: 'Highlights and memories',
    summary: 'Rediscover old entries: on this day, a random entry, time capsules and reminders to reread.',
    intro: [
      '**Highlights** in the journal’s tools gathers what is worth rereading today: time capsules that just opened, birthdays and anniversaries, entries you asked to reread, entries from this day in past years and a random entry.',
      '**Read** opens the entries the journal shows in a quiet reader, like a book.',
      'Some of these can also come by email, if you turn them on in **Profile**: on this day, a monthly recap, the year in review and a writing reminder.',
    ],
  },
  'stats-and-moods': {
    title: 'Stats and moods',
    summary: 'Your writing in numbers, your moods over time and your year in review.',
    intro: [
      '**Insights** › **Stats** shows how much and when you write, your streaks and records, the tags you use, the words you use most and your moods over time. Moods come from what you record on your entries, without AI.',
      '**Insights** › **Year in review** compares a year of writing with the year before.',
      '**Insights** › **Life tracking**, once turned on in **Profile** › **Appearance**, follows the areas of your life with your own ratings and numbers.',
      'Quiet mode (**Profile** › **Appearance**) hides the numbers that measure how much you write.',
    ],
  },
  ai: {
    title: 'AI features',
    summary: 'Optional help from AI, your own key or model, and how to keep a diary away from it.',
    intro: [
      'Every AI feature is optional, and most run only when you ask: tag suggestions, rephrasing, summaries, a chat about an entry, meaning search, duplicates, insights and help with books.',
      'In **Profile** › **AI Configuration** you can add your own key and pick models. Each diary has its own **AI** choice in **Manage Diaries**: **On**, **Off**, **Ask each time** or **My own model only**, which sends the diary’s AI to a model server you run, and transcribes its recordings on your device.',
      'The server can turn AI off for everyone. Live dictation and prompt cards need no AI.',
    ],
  },
  'books-and-memoir': {
    title: 'Books and memoir',
    summary: 'Answer a question a week about your life, and turn entries into a book.',
    intro: [
      '**Journaling** › **Memoir** asks one question a week about your life, chapter by chapter. You can answer in writing or by voice.',
      'The book converter, in **Data** › **Import/Export**, turns a diary, a saved search or chosen entries into a book: PDF, EPUB, HTML or Markdown, with chapters, a cover and optional AI prose.',
    ],
  },
  'import-and-export': {
    title: 'Import and export',
    summary: 'Bring entries in from files and other apps, export them, and sync with cloud storage.',
    intro: [
      '**Data** › **Import/Export** exports your entries as TXT, JSON, Markdown, CSV, PDF, EPUB, HTML or a Markdown folder, and imports TXT, JSON and Markdown files.',
      'It also imports from Day One, Journey, Obsidian and Logseq daily notes and Google Keep, imports a calendar, keeps notes on a book you read, and can sync with Google Drive, OneDrive or Dropbox on a schedule.',
      '**Profile** has a download of all your data.',
    ],
  },
  'sharing-and-social': {
    title: 'Sharing, feed and social',
    summary: 'Public entries, the feed, followers, comments and private share links.',
    intro: [
      'An entry is private until you make it **Public** or share it with **Selected people**. Public entries appear in **Social** › **Feed**, where others can like and comment on them.',
      '**More actions** on an entry also offers a private link for one person, and a picture of the entry to post elsewhere.',
      'Sharing can be paused by the server. Entries already public then stay public.',
    ],
  },
  messages: {
    title: 'Messages',
    summary: 'Write privately to the people you follow who follow you back.',
    intro: [
      '**Social** › **Messages** holds your conversations, one to one or in groups, with writers you follow who follow you back.',
      'In **Profile**, you can also accept message requests from writers you do not follow back.',
    ],
  },
  'privacy-and-account': {
    title: 'Privacy, security and account',
    summary: 'Your profile, password, two-factor sign-in, PIN lock, privacy blur and account deletion.',
    intro: [
      'Your settings are in **Profile**: your name and picture, appearance and language, password, two-factor codes by email, active sessions, account activity, access tokens, your data download and account deletion.',
      'For privacy at a glance: **Blur entry text** hides entry text on screen, and a PIN can lock a diary or an entry.',
    ],
  },
  'notifications-and-emails': {
    title: 'Notifications and emails',
    summary: 'The bell in the menu, and the emails you can choose to receive.',
    intro: [
      'The bell in the menu tells you about comments, likes, new followers and follow requests, unread messages and moderation decisions about your entries.',
      'Every email beyond your account’s own is off until you turn it on in **Profile**: on this day, a monthly recap, the year in review, a writing reminder and the weekly memoir question. Each one has a link to stop it.',
    ],
  },
  moderation: {
    title: 'Moderation and reporting',
    summary: 'Report an entry in the feed, and what happens next.',
    intro: [
      'In the feed, the menu beside another writer’s name offers to report an entry. An admin reviews each report and decides what to do.',
      'If a decision concerns you, the bell tells you, with a way to appeal.',
    ],
  },
  troubleshooting: {
    title: 'Troubleshooting and questions',
    summary: 'Writing offline, a missing feature, emails that do not arrive, and other common questions.',
    intro: [
      'Thoughty keeps working without a connection once you have opened it online: your draft stays on the device and is saved as soon as Thoughty can be reached again.',
      'If a feature you expect is missing, it may be turned off on your server, or off for the diary you are in. If an email does not arrive, check your spam folder and that your address is verified.',
    ],
  },
};

export default categories;
