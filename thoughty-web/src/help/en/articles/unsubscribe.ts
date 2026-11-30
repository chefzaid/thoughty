import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'unsubscribe',
  category: 'notifications-and-emails',
  title: 'Stop an email',
  summary: 'Turn off an email from the email itself in one click, or from your profile.',
  route: '/profile',
  related: ['email-choices', 'writing-reminder-email', 'monthly-recap-email', 'on-this-day'],
  sections: [
    {
      heading: 'From the email',
      steps: [
        'At the bottom of the email, press the link to stop these emails. You do not need to sign in.',
        'The **Unsubscribe** page says which email was turned off, such as “You won’t receive monthly recap emails anymore.”',
      ],
      paragraphs: [
        'Only that email stops; the others stay as they were. Your email app may also offer its own unsubscribe button, which does the same. The memoir’s weekly question has no such link: its email points to **Memoir settings**.',
      ],
    },
    {
      heading: 'From your profile',
      paragraphs: [
        'In **Profile**, turn off the email’s switch, such as **Email me a monthly recap**. For the memoir’s question, turn off **Email me each week’s question** in **Memoir settings**.',
      ],
    },
  ],
  tips: [
    'Turned one off by mistake? Turn it back on in your profile at any time.',
  ],
  limits: [
    'The link that stops the writing reminders stops every diary’s reminder too.',
    'Emails about your account, such as a reset link or a sign-in code, cannot be stopped.',
    'An old or damaged link says “This unsubscribe link is not valid. Turn the emails off in your profile instead.”',
  ],
};

export default article;
