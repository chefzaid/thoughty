import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'appeal-a-decision',
  category: 'moderation',
  title: 'Appeal a decision',
  summary: 'Ask for a moderation decision to be looked at again, through the contact form.',
  route: '/contact?topic=appeal',
  related: ['moderation-decisions', 'report-an-entry', 'contact-support'],
  sections: [
    {
      heading: 'Send an appeal',
      steps: [
        'Open the bell and press **Appeal this decision** under the decision.',
        'The contact page opens, marked as an appeal. Fill in your **Name** and **Email**.',
        'In **Message**, say which entry or decision it is about and why you disagree.',
        'Press **Send message**.',
      ],
      screenshot: {
        id: 'contact-appeal',
        alt: 'The Send a message form with the note You are appealing a moderation decision, the Name, Email and Message fields, and the Send message button.',
        caption: 'A person reads every appeal.',
      },
    },
    {
      heading: 'What happens next',
      paragraphs: [
        'Your appeal goes by email to the Thoughty team, marked as an appeal, and a person answers you by email. If it is upheld, an admin can lift a suspension or a ban, and the bell tells you when your sharing is restored.',
      ],
    },
  ],
  limits: [
    'The message takes 10 to 5,000 characters. Leave out passwords and anything you would not put in an email.',
  ],
};

export default article;
