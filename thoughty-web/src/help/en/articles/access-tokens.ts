import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'access-tokens',
  category: 'privacy-and-account',
  title: 'Let your own scripts in with an access token',
  summary: 'Make a token so your scripts, iOS Shortcuts or Zapier can write entries or read them, without your password.',
  route: '/profile',
  related: ['account-activity', 'active-sessions', 'delete-account', 'what-is-encrypted'],
  sections: [
    {
      heading: 'Make a token',
      steps: [
        'Open **Profile** and find **Access tokens**.',
        'Under **New access token**, give it a **Name**, then tick what it may do: **Write new entries**, **Read entries** or both.',
        'Choose when it **Expires**: in 30 days, 90 days, a year, or **Never**.',
        'Press **Create token**, then **Copy**. This is the only time the token is shown: keep it somewhere safe, such as your password manager, and press **Done**.',
      ],
    },
    {
      heading: 'What a token can do',
      paragraphs: [
        'A token opens only Thoughty’s small public API: writing a private entry, listing your entries, and listing your diaries. Send it as `Authorization: Bearer` followed by the token; the section in your profile gives the address.',
        'The list then shows each token’s name, its first characters, what it may do, and when it was created, last used and expires.',
      ],
    },
    {
      heading: 'Revoke a token',
      paragraphs: [
        'Press **Revoke** beside it and confirm. It stops working at once; anything that uses it needs a new token.',
      ],
    },
  ],
  limits: [
    'You can hold up to 10 tokens.',
    'A token never unlocks anything: locked and sealed entries come without their text.',
    'Making and revoking tokens show in your account activity. Deleting your account revokes them all.',
  ],
};

export default article;
