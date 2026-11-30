import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'contact-support',
  category: 'troubleshooting',
  title: 'Contact support',
  summary: 'Write to the Thoughty team with the contact form, and know where ideas and appeals go.',
  route: '/contact',
  related: ['error-messages', 'appeal-a-decision', 'cant-sign-in', 'delete-account'],
  sections: [
    {
      heading: 'Send a message',
      steps: [
        'Open the Contact page: **Contact Us** at the bottom of every public page, or **Write to us** at the end of a help article.',
        'Under **Send a message**, fill in your **Name** and the **Email** to answer (yours is filled in when you are signed in).',
        'In **Message**, say what you were doing, what you expected and what happened, with the exact words of any message.',
        'Press **Send message**. The page says “Thank you, your message was sent. We will reply by email.”',
      ],
    },
    {
      heading: 'Ideas and appeals',
      paragraphs: [
        'An idea for a feature? Press **Open the community board**, below the form, to share it where others can vote for it. To ask for a moderation decision to be looked at again, use **Appeal this decision** in the bell.',
      ],
    },
  ],
  tips: [
    'The Contact page also lists crisis lines, if you are going through something hard.',
  ],
  limits: [
    'A message takes 10 to 5,000 characters. Leave out passwords and anything you would not put in an email.',
    'One address can send 5 messages an hour. If the page says “Messages cannot be sent from this page right now. Share ideas on the community board instead.”, your server cannot send them; “Your message could not be sent. Try again in a few minutes.” means the mail server refused it for now. What you wrote stays in the form.',
  ],
};

export default article;
