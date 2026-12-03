import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'language-and-theme',
  category: 'privacy-and-account',
  title: 'Choose the language and theme',
  summary: 'Pick English, French or Spanish and a light or dark look, before you sign in and in your profile.',
  route: '/profile',
  related: ['create-account', 'sign-in', 'quiet-mode', 'email-choices', 'reading-comfort'],
  sections: [
    {
      heading: 'Before you sign in',
      paragraphs: [
        'The public pages (the home page, sign-in and sign-up, the help center, Contact and the others) follow your browser’s language and your system’s light or dark mode.',
      ],
      steps: [
        'Use **EN**, **FR** or **ES** in the bar at the top of the page to change the language.',
        'Use the sun or moon button beside them (**Use the light theme** or **Use the dark theme**) to change the look.',
      ],
    },
    {
      heading: 'In your account',
      steps: [
        'Open **Profile** › **Appearance**.',
        'Choose the **Language** and the **Theme**, and the font and reading comfort if you like.',
        'Press **Save Changes**. They follow you to every device.',
      ],
    },
  ],
  tips: [
    'A new account starts in the language and theme the sign-up page was shown in.',
    'Emails about your account, and the emails you choose, are written in your profile’s language.',
  ],
  limits: [
    'The choice made before signing in is kept in this browser only and sent nowhere. Once you sign in, your profile’s settings win.',
    'The help center and the other public pages have an address in each language (`/fr/help` in French, `/es/help` in Spanish): the address decides the language they are shown in.',
  ],
};

export default article;
