import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'for-admins',
  category: 'moderation',
  title: 'For admins: the moderation page',
  summary: 'Read the reported entries, decide on each one, and lift a restriction.',
  route: '/moderation',
  related: ['report-an-entry', 'moderation-decisions', 'appeal-a-decision'],
  sections: [
    {
      heading: 'The reports',
      paragraphs: [
        'Admins find **Social** › **Moderation**. It lists the entries with open reports, the most severe first, each with its text and writer, the **Reasons given**, how many readers reported it, the **AI pre-check** for each report and the readers’ notes, never who reported.',
      ],
      screenshot: {
        id: 'moderation-page',
        alt: 'A reported entry by ines: Low severity, Reported by 2 readers, Public; its text; Reasons given (Spam: 2); the AI pre-check of each report, one not checked; a note from a reader; and the Decision with Uphold the reports chosen, Reason the writer is told, the Actions and the Uphold button.',
        caption: 'One reported entry, ready for a decision.',
      },
    },
    {
      heading: 'Decide',
      steps: [
        'Choose **Dismiss the reports**, or **Uphold the reports**.',
        'To uphold them, pick the **Reason the writer is told** and one or more actions: **Ask the writer to make it private** by a date, hide or remove it **In the feed**, **Suspend the writer from sharing** until a date, or **Ban the writer from sharing for good**.',
        'Press **Uphold** or **Dismiss**.',
      ],
      paragraphs: [
        'Every decision is logged with the admin who took it, and the writer is told in their bell.',
      ],
    },
    {
      heading: 'Lift a restriction',
      steps: [
        'Under **Restricted writers**, find the writer.',
        'Press **Lift restriction** and write why, for example an upheld appeal. The note stays in the moderation log, for admins alone.',
      ],
      paragraphs: [
        'The writer may share again at once and is told so. Entries moderation hid or removed stay hidden.',
      ],
    },
  ],
  limits: [
    'A suspension and a ban cannot be chosen together.',
    'The moderation page stays available while sharing is paused.',
  ],
};

export default article;
