import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'sign-in',
  category: 'privacy-and-account',
  title: 'Sign in and sign out',
  summary: 'Sign in with your email or username, a sign-in code or single sign-on, and sign out so nothing of yours stays on the screen.',
  route: '/login',
  related: ['create-account', 'cant-sign-in', 'two-factor', 'active-sessions', 'change-password'],
  sections: [
    {
      heading: 'Sign in',
      steps: [
        'On the home page, press **Sign In**.',
        'Enter your **Email or Username** and your **Password**. Upper and lower case do not matter in the email or the username.',
        'Press **Sign In**. The journal opens.',
      ],
    },
    {
      heading: 'With two-factor authentication',
      paragraphs: [
        'If you turned on two-factor authentication, the page then asks for the 6-digit code it sent to your email. Type it in **Verification code** and press **Verify and sign in**. **Resend code** sends a new one. Each sign-in attempt lasts 10 minutes: after that, start again with your password.',
      ],
    },
    {
      heading: 'With single sign-on or Google',
      paragraphs: [
        'Where your server is set up for them, the sign-in page also offers **Continue with SSO** and **Continue with Google**. If you already have an account with the same verified email address, you sign in to that account; otherwise a new account is made with the name your provider gives.',
      ],
    },
    {
      heading: 'Sign out',
      paragraphs: [
        'Press **Logout**, beside your profile in the menu. You are signed out at once, in every tab of this browser, and nothing of your journal stays on the page: whoever signs in next on this browser sees only their own.',
        'A session you do not use for 7 days ends on its own, and so does one you sign out from another device or end by changing your password. Thoughty then asks you to sign in again.',
      ],
    },
  ],
  tips: [
    'Forgot your password? Press **Forgot password?** on the sign-in page.',
    'On a shared computer, sign out when you are done, and use **Blur entry text** while someone is looking.',
  ],
  limits: [
    'After 5 sign-in tries in 15 minutes, the page says “Too many attempts. Wait a moment and try again.”',
    'An account that signs in with single sign-on or Google has no Thoughty password, unless it had one before.',
  ],
};

export default article;
