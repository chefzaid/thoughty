import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quick-capture',
  category: 'writing',
  title: 'Jot down a quick note from any page',
  summary: 'Catch a thought in a small box over the page you are on, saved as a private entry for today.',
  route: '/journal',
  related: ['the-menu', 'composer', 'first-entry', 'auto-tag', 'install-thoughty'],
  sections: [
    {
      heading: 'Write a quick note',
      steps: [
        'Press **Quick capture** (the lightning in the menu), or `Ctrl+Shift+Space` from any page, even while typing (`Cmd+Shift+Space` on a Mac).',
        'Write. `Enter` starts a new line, and the box grows with your text.',
        'Press **Save**, or `Ctrl+Enter` (`Cmd+Enter` on a Mac).',
      ],
      paragraphs: [
        'The note is saved as a private entry dated today in your default diary, and you stay where you were. A message says **Saved as a private entry for today.**, with **View entry** to open it.',
      ],
      screenshot: {
        id: 'quick-capture',
        alt: 'The Quick capture box over the journal, with a two-line note, the line saying the note is saved as a private entry for today in the default diary, the hint Enter adds a line · Ctrl+Enter saves, and the Cancel, Open in full and Save buttons.',
        caption: 'A note caught in passing, over whatever page you are on.',
      },
    },
    {
      heading: 'Log a value or a log item',
      steps: [
        'With Life tracking on, open quick capture and choose **Value** or **Log item** under **What to capture**.',
        'For a value, choose the **Metric**: the value is for its current period, this month for a monthly one. Type the **Value** as you would in its grid: a score, `7:30`, yes or no, `n/a`, or `4 | flu` with a marker.',
        'For a log item, choose the **Log** and give the item a **Title**: it is saved as done today, and you add its other fields on the area’s page.',
        'Press **Save**. The message that follows opens the area.',
      ],
      paragraphs: [
        'The metrics offered are the ones the check-in asks for, each in its current period. Each time quick capture opens, it starts on the note.',
      ],
    },
    {
      heading: 'Need more room?',
      paragraphs: [
        '**Open in full** takes your note to the journal’s composer, after anything already there, so you can add a title, tags, a mood or files before saving.',
      ],
    },
  ],
  tips: [
    'Closing the box with **Cancel**, `Esc` or a click outside keeps what you typed for the next time you open it.',
    'With automatic tagging on (**Profile** › **AI Configuration** › **Automatic Tag Limit**), the note gets its tags from AI; otherwise it is saved without tags.',
  ],
  limits: [
    'A quick note is plain text, with no title, time or mood. If it cannot be saved, the box stays open with your text and the reason.',
    'Quick capture does not open over focus mode or another dialog.',
  ],
};

export default article;
