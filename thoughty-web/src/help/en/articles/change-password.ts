import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'change-password',
  category: 'privacy-and-account',
  title: 'Change or reset your password',
  summary: 'Change your password in your profile, or choose a new one from an emailed link when you forgot it.',
  route: '/profile',
  related: ['sign-in', 'active-sessions', 'two-factor', 'cant-sign-in'],
  sections: [
    {
      heading: 'Change it',
      steps: [
        'Open **Profile** and find the **Privacy** section.',
        'Enter your **Current Password**, then the **New Password** and the same in **Confirm New Password**.',
        'Press **Change Password**.',
      ],
      paragraphs: [
        'A new password needs at least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol; the rule is written under the field.',
        'Changing it ends every session of your account: your other devices are signed out at once, and this one asks you to sign in again with the new password within 15 minutes.',
      ],
    },
    {
      heading: 'Reset a forgotten password',
      steps: [
        'On the sign-in page, press **Forgot password?**.',
        'Enter your email and press **Send Reset Link**. The page says the same for every address, so nobody learns which ones have an account.',
        'Open the link in the email. It works once, for one hour, and only the newest link works.',
        'On **Choose a new password**, type it twice and press **Save the new password**. Every device is signed out, this one included; sign in with the new password (and your code, if two-factor authentication is on).',
      ],
    },
  ],
  tips: [
    'Something in your account activity you do not recognize? Change your password, then **Sign out other sessions**.',
  ],
  limits: [
    'An account that signs in with single sign-on or Google has no password to change: “This account has no password to change, as it signs in with another provider.”',
    'A used or expired link says “This password reset link is invalid, has expired, or was already used.” and asks for your email to send a new one.',
    'Reset links can be asked for 3 times an hour.',
  ],
};

export default article;
