import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'report-an-entry',
  category: 'moderation',
  title: 'Report an entry',
  summary: 'Tell an admin about an entry in the feed that should not be there. The writer never learns who reported it.',
  route: '/feed',
  related: ['moderation-decisions', 'mute-and-block', 'comment-controls', 'the-feed'],
  sections: [
    {
      heading: 'Report it',
      steps: [
        'In the feed, press the ⋯ button beside the writer’s name and choose **Report this entry**.',
        'Choose why: **Violence or threats**, **Hate**, **Harassment**, **Self-harm**, **Sexual content**, **Spam** or **Something else**.',
        'If you like, add a note for the admin, up to 500 characters. Only the admin reads it.',
        'Press **Send report**.',
      ],
      screenshot: {
        id: 'report-dialog',
        alt: 'The dialog Report this entry by sam: Why are you reporting it? with Spam chosen among the seven reasons, a note for the admin, and the Cancel and Send report buttons.',
        caption: 'The writer is never told who reported their entry.',
      },
    },
    {
      heading: 'What happens next',
      paragraphs: [
        'First, an AI pre-check reads the entry’s title and text and gives the report a severity, so the most serious ones are looked at first. It never sees who reported, your note or the writer’s name.',
        'Then an admin reads the entry with the reports and decides: leave it, or act on it, for example by asking the writer to make it private or hiding it from the feed. You stay anonymous throughout.',
      ],
    },
  ],
  tips: [
    'For **Self-harm**, the dialog also lists support lines you can call now, for the writer or for yourself.',
    'To stop seeing a writer straight away, mute or block them from the same menu.',
    'To report the AI chat a writer shared under an entry, open it with **AI chat shared** and press **Report this AI chat**: the same reasons, once per chat, besides any report of the entry.',
  ],
  limits: [
    'You can report an entry you can read in the feed, once, and never your own or a teaser of a writer who approves followers.',
    'You can send up to 10 reports an hour.',
    'The AI pre-check is skipped when no AI is set up, AI is off on your server, or the entry’s diary keeps its entries away from AI. The report still goes to an admin.',
    'Nothing can be reported while your server has paused sharing.',
  ],
};

export default article;
