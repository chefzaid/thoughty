import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'active-sessions',
  category: 'privacy-and-account',
  title: 'See where you are signed in, and sign out other devices',
  summary: 'List the browsers signed in to your account, and end the ones you no longer use.',
  route: '/profile',
  related: ['account-activity', 'sign-in', 'change-password', 'two-factor'],
  sections: [
    {
      heading: 'Your active sessions',
      paragraphs: [
        'Each browser or device signed in to your account is a session. Open **Profile** and find **Active sessions** in the **Privacy** section: each one shows when it was created and when it expires. The one you are using is the **Current session**.',
      ],
      screenshot: {
        id: 'active-sessions',
        alt: 'The Active sessions table: the Current session and sessions 38 and 35, each with its Created and Expires dates and a Revoke button, the current one greyed out, and the Sign out other sessions button below.',
        caption: 'Three sessions: this browser and two others.',
      },
    },
    {
      heading: 'End a session',
      steps: [
        'Press **Revoke** on the session to end it. That browser is signed out, and loses its live updates at once.',
        'Or press **Sign out other sessions** to end every session but this one.',
      ],
    },
  ],
  tips: [
    'A session expires 7 days after it was last used; each time you come back, it starts again.',
    'Changing or resetting your password, and deleting your account, end every session too.',
  ],
  limits: [
    'The list does not name the browser of each session: **Account activity**, just below, says which browser and system each sign-in came from.',
    'You cannot revoke the session you are using: press **Logout** instead.',
  ],
};

export default article;
