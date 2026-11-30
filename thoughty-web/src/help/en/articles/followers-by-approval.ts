import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'followers-by-approval',
  category: 'sharing-and-social',
  title: 'Approve your followers',
  summary: 'Make new followers ask first, so only the people you approve read your public entries.',
  route: '/profile',
  related: ['follow-writers', 'share-with-selected-people', 'message-requests', 'mute-and-block'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** › **Public entries**.',
        'Turn on **Followers by approval**. It is saved at once.',
      ],
      paragraphs: [
        'The followers you already have stay approved. From now on, **Follow** on your entries reads **Ask to follow** for everyone else.',
      ],
    },
    {
      heading: 'Answer a request',
      paragraphs: [
        'The bell tells you when someone asks. In the feed’s **Following** tab, **Asking to follow you** lists them, each with a tick to approve and a cross to decline. A declined writer is not told.',
      ],
    },
    {
      heading: 'What others see before you approve them',
      paragraphs: [
        'A writer you have not approved sees your public entries as a short card: your name, the day and the title, with **Ask to follow** where the text would be. Topics and searches never list such an entry.',
      ],
      screenshot: {
        id: 'feed-teaser',
        alt: 'An entry by lena shown as a teaser: her name, May 12, 2026, the title Letters from my grandmother, the note that only the followers lena approves can read it, and the Ask to follow button.',
        caption: 'How an entry of a writer who approves followers looks before they approve you.',
      },
    },
    {
      heading: 'When you ask to follow someone',
      paragraphs: [
        'Press **Ask to follow**. The button then reads **Requested**; press it again, or the cross beside the writer under **Waiting for approval**, to withdraw the request.',
      ],
    },
  ],
  limits: [
    'Turning the switch off asks first, then approves every request still waiting (**Turn off and approve**).',
    'Blocking a writer ends their request too.',
  ],
};

export default article;
