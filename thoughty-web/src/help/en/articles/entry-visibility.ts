import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-visibility',
  category: 'sharing-and-social',
  title: 'Choose who reads an entry',
  summary: 'Every entry is private, public or shared with selected people. Change it as you write, on the entry, or for many entries at once.',
  route: '/journal',
  related: ['share-with-selected-people', 'the-feed', 'private-share-links', 'share-as-image', 'diaries', 'sharing-paused', 'pin-lock'],
  sections: [
    {
      heading: 'Private, public or selected people',
      paragraphs: [
        '**Private**: only you read it. This is how every entry starts unless you choose otherwise.',
        '**Public**: it appears in **Social** › **Feed**, where signed-in writers can read, like, comment on and save it. People who are not signed in never see it.',
        '**Selected people**: only the approved followers you choose read it, in their feed.',
      ],
    },
    {
      heading: 'Change it',
      steps: [
        'In the composer or the entry editor, press the lock button to switch between **Private** and **Public**: it shows a padlock while the entry is private, and turns into a green globe once it is public.',
        'To share with a few people instead, press the button with two people beside it, **Share with selected people**.',
        'On a saved entry, press the same button on its card. Pressed on a public entry, it makes the entry private again.',
        'To change several entries, select them in the journal and use **Make public** or **Make private** in the bar that appears.',
      ],
    },
    {
      heading: 'Before an entry goes public',
      paragraphs: [
        'If the entry names people, with an `@` mention or a name from your People page, a dialog lists them first. Choose their initials or a word such as “a friend” for each, then press **Replace** to change the words without sharing anything yet, or **Share anyway** to share as written. The check happens in your browser; nothing about it is sent.',
      ],
    },
  ],
  tips: [
    'A diary’s **Default Visibility**, in **Manage Diaries**, can make its new entries start public. The choice on each entry always wins.',
    'An AI chat you shared under an entry has the same readers as the entry: making the entry private hides the chat at once, and sharing the entry again brings it back.',
  ],
  limits: [
    'A time capsule and an entry locked with your PIN stay private.',
    'Your server can pause sharing. New entries are then saved private and nothing can be made public, while entries already public stay public.',
    'Moods and feelings are never shown in the feed, and a place is never shared.',
    'While **Share in the public feed** is off in **Profile**, no entry can be made public. Sharing with selected people still works.',
  ],
};

export default article;
