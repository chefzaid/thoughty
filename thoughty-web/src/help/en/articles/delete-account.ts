import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'delete-account',
  category: 'privacy-and-account',
  title: 'Delete your account',
  summary: 'What deleting your account does, how to do it, and what happens in the 30 days after.',
  route: '/profile',
  related: ['download-your-data', 'export-entries', 'what-is-encrypted', 'contact-support', 'shared-diaries'],
  sections: [
    {
      heading: 'Before you start',
      paragraphs: [
        'Deleting your account cannot be undone from the app. Keep what you want first: **Download My Data** in the same section gives a file of everything, and an export keeps your entries in a form you can read or import elsewhere.',
      ],
    },
    {
      heading: 'Delete it',
      steps: [
        'Open **Profile** and scroll to the end of the **Privacy** section.',
        'Press **Delete Account** and read the warning.',
        'Type `DELETE` in the first field and, if you sign in with a password, your password in the second.',
        'Press **Confirm Delete**.',
      ],
      screenshot: {
        id: 'delete-account',
        alt: 'The Delete Account part of the profile: the warning that the action cannot be undone and that everything will be permanently deleted within 30 days, the Type DELETE to confirm and Enter your password fields, and the Cancel and Confirm Delete buttons.',
        caption: 'Nothing happens until you type DELETE and confirm.',
      },
    },
    {
      heading: 'What happens next',
      paragraphs: [
        'You are signed out at once, on every device, and you can no longer sign in. Your access tokens stop working, you leave your group conversations, and an email confirms the deletion.',
        'Within 30 days, your account and everything in it are erased for good: entries, files, diaries and settings, and also your comments, likes and follows.',
      ],
      policyLinks: [{ label: 'How long Thoughty keeps each kind of data', section: 'privacy-retention' }],
    },
  ],
  limits: [
    'Signing in to a deleted account fails. With Google or single sign-on, it says “This account has been deleted. Contact support if you think this is a mistake.”',
    'If you did not ask for it, write at once from the Contact page, as the email says.',
    'Deleting your account takes you out of every shared diary at once. The co-writers of your diaries get their entries back in their own default diary, and what you wrote in others’ diaries is deleted with your account.',
  ],
};

export default article;
