import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'pin-lock',
  category: 'privacy-and-account',
  title: 'Lock a diary or an entry with a PIN',
  summary: 'Hide a whole diary or a single entry behind a 4-digit PIN, and unblur them only when you type it.',
  route: '/profile',
  related: ['privacy-blur', 'diaries', 'what-is-encrypted', 'entry-visibility'],
  sections: [
    {
      heading: 'Choose your PIN',
      steps: [
        'Open **Profile** and find **PIN lock** in the **Privacy** section.',
        'Type 4 digits in **New PIN** and again in **Type the PIN again**.',
        'Press **Save PIN**. One PIN unlocks everything you lock.',
      ],
    },
    {
      heading: 'Lock a diary or an entry',
      steps: [
        'For a diary: in **Manage Diaries**, press the lock button beside it.',
        'For an entry: open **More actions** on it and choose **Lock with PIN**.',
        'Confirm with **Lock**. Public entries become private, and their share links stop opening while they are locked.',
      ],
      paragraphs: [
        'A locked entry shows as a card with its title and grey bars where the text would be: the words are not even sent to your browser.',
      ],
      screenshot: {
        id: 'locked-entry',
        alt: 'A locked entry in the journal: a padlock, the title Walk by the river, Locked with your PIN, grey bars in place of the text, and the Unblur with PIN button.',
        caption: 'A locked entry, until you type your PIN.',
      },
    },
    {
      heading: 'Read your locked entries',
      paragraphs: [
        'Press **Unblur with PIN** on a locked entry, or show the blurred text with the eye button in the menu (or `Ctrl+Shift+E`). Type your PIN and press **Unblur**. Everything you locked shows until you do nothing for 15 minutes, blur the text again, close or reload the tab, or sign out.',
        'Until then, locked entries stay out of search, Highlights, the reader, tags, Stats, the year in review, books, exports and AI features, and no email or cloud sync ever includes them.',
      ],
    },
  ],
  tips: [
    'An entry in a locked diary says **Locked with its diary** in its menu.',
    'Change the PIN with **Change PIN** and your **Current PIN**. Forgot it? Press **Forgot your PIN?** and use your **Account password** (and the **Code from the email** when two-factor authentication is on).',
  ],
  limits: [
    'A PIN lock hides entries on your account; it is not encryption. The text stays on the server as it was.',
    'After a wrong PIN, Thoughty says how many tries are left. The fifth wrong one in a row blocks tries for a minute, and each further one doubles the wait, up to a day.',
    '**Remove PIN** removes every lock with it.',
    'Your data download keeps locked entries too, and asks for the PIN first.',
  ],
};

export default article;
