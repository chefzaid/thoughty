import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comment-controls',
  category: 'sharing-and-social',
  title: 'Choose who comments, and hide or pin a comment',
  summary: 'On your public entries, take comments from everyone, from your followers or from no one, and keep the conversation in order.',
  route: '/feed',
  related: ['likes-and-comments', 'mute-and-block', 'report-an-entry'],
  sections: [
    {
      heading: 'Who can comment',
      steps: [
        'In the feed, open **My public entries** and open the comments of your entry.',
        'Choose in **Who can comment**: **Everyone**, **Your followers**, or **No one (closed)**.',
      ],
      paragraphs: [
        'Closed comments stay readable, but nobody, you included, can add one. Readers who cannot comment are told why instead of seeing the field.',
      ],
      screenshot: {
        id: 'comment-controls',
        alt: 'The comments of Robin’s entry: Who can comment set to Everyone, maya’s comment marked Pinned with Unpin and Hide, sam’s comment with Pin and Hide, and ines’s comment marked Hidden: only you and ines see it, with Show.',
        caption: 'A pinned comment on top, and a hidden one only you and its writer see.',
      },
    },
    {
      heading: 'Hide or pin a comment',
      paragraphs: [
        '**Hide** keeps a comment visible only to you and its writer, marked hidden for both of you; **Show** brings it back.',
        '**Pin** keeps one comment on top of the others; **Unpin** lets it go back to its place. Pinning a comment replaces the one pinned before.',
      ],
    },
    {
      heading: 'A default for every entry',
      paragraphs: [
        '**Profile** › **Public entries** › **Who can comment** sets the choice for all your public entries. An entry follows it until you choose otherwise on that entry.',
      ],
    },
  ],
  limits: [
    'A hidden comment must be shown again before it can be pinned.',
    'Hidden comments count in no total, leaderboard or badge for anyone else.',
  ],
};

export default article;
