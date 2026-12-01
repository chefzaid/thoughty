import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'mute-and-block',
  category: 'sharing-and-social',
  title: 'Mute or block a writer',
  summary: 'Keep a writer out of your feed, or stop them and you from seeing or reaching each other. Neither is told.',
  route: '/feed',
  related: ['report-an-entry', 'follow-writers', 'comment-controls', 'message-requests', 'shared-diaries'],
  sections: [
    {
      heading: 'Mute or block from the feed',
      steps: [
        'Press the ⋯ button beside the writer’s name in the feed.',
        'Choose to mute them, or to block them. Blocking asks you to confirm with **Block**.',
      ],
      screenshot: {
        id: 'writer-menu',
        alt: 'The menu beside maya’s name in the feed: Write to maya, Mute maya, Block maya and Report this entry.',
        caption: 'The same menu writes to the writer or reports the entry.',
      },
    },
    {
      heading: 'What each one does',
      paragraphs: [
        'Muting takes their entries out of your **Community** and **Following** tabs and their comments out of every thread you read, at once. A follow and your Saved list stay. Their messages still count beside **Messages**, but stay out of the bell.',
        'Blocking ends the follows between you both ways, and takes each of you out of the other’s feed, comments, followers, leaderboard, Saved list and messages. Neither of you can follow, comment on, like or save the other’s entries.',
      ],
    },
    {
      heading: 'Undo it',
      steps: [
        'Open **Profile** › **Privacy** › **Muted and blocked writers**.',
        'Press **Unmute** or **Unblock** beside the writer.',
      ],
      paragraphs: [
        'Unblocking brings back neither the follows nor the saves.',
      ],
    },
  ],
  tips: [
    'To have an entry looked at by an admin, report it from the same menu.',
  ],
  limits: [
    'The writer is never told that you muted or blocked them.',
    'Blocking a writer also takes them out of your shared diaries, and you out of theirs. The entries they wrote in yours stay there, as yours.',
  ],
};

export default article;
