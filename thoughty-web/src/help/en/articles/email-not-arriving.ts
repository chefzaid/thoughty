import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-not-arriving',
  category: 'troubleshooting',
  title: 'An email from Thoughty did not arrive',
  summary: 'Where a missing sign-up link, reset link, code or chosen email may be, and how to ask for it again.',
  related: ['verify-email', 'create-account', 'change-password', 'email-choices', 'cant-sign-in'],
  sections: [
    {
      heading: 'First checks',
      steps: [
        'Wait a few minutes, then look in your spam or junk folder.',
        'Check that you typed the right address. On the sign-up page, **Use another email** takes you back to the form.',
        'Ask again: **Send the email again** after signing up (once a minute), **Resend code** for a sign-in code, **Resend verification email** in **Profile**, or **Forgot password?** again for a reset link.',
      ],
    },
    {
      heading: 'A link that does not work',
      paragraphs: [
        'Each link works once: the sign-up and verification links for 24 hours, a reset link for one hour. Only the newest reset link works, so use the last email you got.',
      ],
    },
    {
      heading: 'An email you turned on',
      paragraphs: [
        '“On this day”, the monthly recap, the year in review, the writing reminder and the memoir question go only to a verified address. If the section in **Profile** says “Verify your email address to get these emails.”, verify your address first.',
        'Each one also says when it can come next. A day, month or year with nothing to tell sends nothing, and a writing reminder does not come on a day you already wrote. Check the **Delivery time**, and your time zone in **Profile** › **Time and calendar**.',
      ],
    },
  ],
  tips: [
    'Add Thoughty’s address to your contacts so its emails are not filtered.',
  ],
  limits: [
    'A reset link is sent only if an account has that address, but the page says the same either way, for privacy.',
    '“We can’t send emails right now. Please try again later.” Emails can’t go out for the moment: try again a little later.',
    'Too many requests for an email say “Too many attempts. Wait a moment and try again.”',
  ],
};

export default article;
