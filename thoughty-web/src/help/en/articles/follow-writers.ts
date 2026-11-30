import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'follow-writers',
  category: 'sharing-and-social',
  title: 'Follow writers and topics',
  summary: 'Follow the writers and the tags you like, see who follows you, and remove a follower quietly.',
  route: '/feed',
  related: ['followers-by-approval', 'the-feed', 'mute-and-block', 'messages'],
  sections: [
    {
      heading: 'Follow a writer or a topic',
      steps: [
        'In the feed, press **Follow** beside a writer’s name. It then reads **Following**; press it again to stop following.',
        'To follow a topic, press a tag under an entry, then **Follow the topic**.',
        'Open the **Following** tab to read their entries.',
      ],
    },
    {
      heading: 'Your Following tab',
      paragraphs: [
        'Above the entries, **People you follow** and **Topics you follow** list what you follow, each with a cross to stop. **Your followers** lists who follows you: only you see it.',
        'The cross beside a follower removes them. They are not told, and they can follow you again.',
      ],
      screenshot: {
        id: 'feed-following',
        alt: 'The Following tab panel: People you follow (maya and sam), Topics you follow (#walks), Asking to follow you (ines, with approve and decline buttons) and Your followers (maya and sam), with the counts Following: 2, Followers: 2 and Requests: 1.',
        caption: 'Who you follow, what you follow, and who follows you.',
      },
    },
  ],
  tips: [
    'Writers you follow who follow you back can write to you in **Messages**.',
  ],
  limits: [
    'A writer who approves their followers gets a request instead: see the article on approving followers.',
    'Following is not there while your server has paused sharing.',
  ],
};

export default article;
