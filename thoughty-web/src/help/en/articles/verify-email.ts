import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'verify-email',
  category: 'privacy-and-account',
  title: 'Verify or add your email address',
  summary: 'Confirm your address so Thoughty can send you sign-in codes, reset links and the emails you choose, or add one to an account without it.',
  route: '/profile',
  related: ['create-account', 'email-not-arriving', 'two-factor', 'email-choices'],
  sections: [
    {
      heading: 'Is your address verified?',
      paragraphs: [
        'At the top of **Profile**, a **Verified** badge beside your name means your address is confirmed. An account made from the sign-up email, with Google or with single sign-on is verified from the start.',
        'A verified address is needed for two-factor codes, for the emails you choose in **Profile** and for the memoir’s weekly question.',
      ],
    },
    {
      heading: 'Verify it',
      steps: [
        'In **Profile**, press **Resend verification email** beside your name.',
        'Open the link in the email. It works once, for 24 hours.',
        'The page says “Your email is verified.” Press **Continue to Thoughty**.',
      ],
    },
    {
      heading: 'Add an address to an account without one',
      paragraphs: [
        'Some older accounts have no email address. They open on **Add your email address** when you sign in, instead of the journal.',
      ],
      steps: [
        'Enter an address you can read and press **Send the confirmation link**.',
        'Open the link in the email (it works once, for 24 hours). The address is set, already verified, and the journal opens.',
        'Back on the page, **I opened the link** checks again, **Send the link again** sends a new one, and **Use another email** lets you change the address.',
      ],
    },
  ],
  tips: [
    'Emails about your account are written in the language of **Profile** › **Appearance**.',
  ],
  limits: [
    'An address another account uses, or one no email can reach, is refused: “No email can reach this address. Enter an address you can read.”',
    'If the link is too old or already used, the page says “This verification link is invalid or has expired.” Ask for a new one.',
    'If emails can’t be sent for a while, the page says “We can’t send emails right now. Please try again later.”',
  ],
};

export default article;
