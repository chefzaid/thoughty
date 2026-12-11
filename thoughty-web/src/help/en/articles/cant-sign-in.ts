import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'cant-sign-in',
  category: 'troubleshooting',
  title: 'You can’t sign in',
  summary: 'What each sign-in message means, and what to do about a password, a code, Google or single sign-on.',
  route: '/login',
  related: ['sign-in', 'change-password', 'two-factor', 'email-not-arriving', 'contact-support'],
  sections: [
    {
      heading: '“Invalid email or password.”',
      paragraphs: [
        'The email, the username or the password does not match an account. Check for a typo and for Caps Lock, or try your username instead of your email. The message is the same when no account has that address, so nobody can learn who has one.',
      ],
      steps: [
        'Still refused? Press **Forgot password?** and set a new password from the emailed link.',
        'Did you sign up with Google or single sign-on? Use **Continue with Google** or **Continue with SSO** again: such an account may have no password.',
      ],
    },
    {
      heading: '“Too many attempts. Wait a moment and try again.”',
      paragraphs: [
        'Sign-in allows 5 tries in 15 minutes. Wait a little, then try again.',
      ],
    },
    {
      heading: 'The code does not work',
      paragraphs: [
        '“Invalid or expired verification code.” The code was mistyped or is too old: press **Resend code** and use the newest email. “This verification code has already been used.” Each code works once. “This sign-in attempt has expired. Start again.” A sign-in attempt lasts 10 minutes: go back and enter your password again.',
      ],
    },
    {
      heading: 'Google or single sign-on',
      paragraphs: [
        '“Your Google account email is missing or not verified.” and “Your single sign-on account is incomplete or not verified.” mean your provider did not confirm your address: verify it there first. “Google sign-in isn’t available right now.” means it can’t be used for now: sign in with your email and password instead. “SSO sign-in did not complete. Try again, or sign in with your Thoughty email and password.” means the trip to your provider was interrupted.',
      ],
    },
    {
      heading: 'Your session ended',
      paragraphs: [
        '“Your session has expired. Please sign in again.” or “Your session is no longer valid. Please sign in again.” You were signed out: after 7 days without using Thoughty, after a password change, or from another device. Sign in again; a draft you were writing stays on the device.',
      ],
    },
  ],
  limits: [
    '“This account has been deleted. Contact support if you think this is a mistake.” A deleted account cannot sign in again.',
    '“This sign-up link is invalid, has expired, or was already used.” Sign up again to get a new link.',
  ],
};

export default article;
