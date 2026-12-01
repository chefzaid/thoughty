import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'likes-and-comments',
  category: 'sharing-and-social',
  title: 'Like and comment',
  summary: 'Like entries and comments in the feed, join the conversation under an entry, and remove a comment.',
  route: '/feed',
  related: ['comment-controls', 'the-feed', 'messages-notifications', 'report-an-entry'],
  sections: [
    {
      heading: 'Like an entry or a comment',
      paragraphs: [
        'Press the heart under an entry, or under a comment, to like it; press it again to take the like back. The number beside it counts the likes.',
      ],
    },
    {
      heading: 'Comment',
      steps: [
        'Press the comments button under the entry. It says how many there are.',
        'Write in **Write a comment**, up to 1,000 characters.',
        'Press **Post**.',
      ],
      screenshot: {
        id: 'feed-comments',
        alt: 'An entry by maya, Market morning, with 5 likes, the Save and Write about this buttons, its comments open: one by sam, Save me some next time!, and the Write a comment field with the Post button.',
        caption: 'An entry with its comments open.',
      },
    },
    {
      heading: 'Remove a comment',
      paragraphs: [
        'The bin button removes your own comment, or any comment on your own entries, once you confirm. It is removed for everyone.',
      ],
    },
  ],
  tips: [
    'The writer of the entry is told about your comment and your like in their bell, and you are told about theirs on your entries.',
    'While the comments of your own entry, or of one you commented on, are open, new comments and likes show within a second, without reopening it.',
    'When a writer shared the AI chat of an entry, **AI chat shared** under it opens that chat: like it and comment on it the same way. Its writer is told in their bell, and can remove any comment on it.',
  ],
  limits: [
    'You cannot like your own entries or comments.',
    'The writer can close comments, keep them to their followers, or hide a comment.',
  ],
};

export default article;
