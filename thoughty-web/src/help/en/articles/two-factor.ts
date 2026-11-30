import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'two-factor',
  category: 'privacy-and-account',
  title: 'Turn on two-factor sign-in codes',
  summary: 'Ask for a 6-digit code by email after your password each time you sign in.',
  route: '/profile',
  related: ['sign-in', 'verify-email', 'pin-lock', 'active-sessions'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'Open **Profile** and find **Two-factor authentication** in the **Privacy** section.',
        'Press **Enable two-factor authentication**. Thoughty emails a 6-digit code to your verified address.',
        'Type it in **Verification code** and press **Confirm and enable**. The status turns to **Enabled**.',
      ],
      screenshot: {
        id: 'two-factor-setup',
        alt: 'The Two-factor authentication setting, Disabled, with the Verification code field, the Confirm and enable button and the message Enter the code sent to your verified email.',
        caption: 'The code comes by email; type it to turn two-factor authentication on.',
      },
    },
    {
      heading: 'Signing in with it',
      paragraphs: [
        'After your password, the sign-in page asks for the code sent to your email. It works for 10 minutes and only once; **Resend code** sends a new one.',
      ],
    },
    {
      heading: 'Turn it off',
      steps: [
        'Press **Disable two-factor authentication**.',
        'Enter your **Current Password** and press **Disable two-factor authentication** again.',
      ],
    },
  ],
  tips: [
    'With two-factor authentication on, resetting a forgotten PIN also asks for a code from the email.',
  ],
  limits: [
    'It needs an account with a password and a verified email address: the profile says “Email codes are available for password accounts only.” or “Verify your email before enabling two-factor authentication.”',
    'The codes come by email only: there is no authenticator app.',
    'A wrong or old code says “Invalid or expired verification code.”',
  ],
};

export default article;
