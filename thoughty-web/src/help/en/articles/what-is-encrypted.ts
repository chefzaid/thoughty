import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'what-is-encrypted',
  category: 'privacy-and-account',
  title: 'What is encrypted, and what is not',
  summary: 'An honest account of how your journal is protected: on the way, on the server, and what the PIN lock does.',
  related: ['pin-lock', 'download-your-data', 'ai-overview', 'delete-account'],
  sections: [
    {
      heading: 'On the way',
      paragraphs: [
        'Thoughty is served over HTTPS only, so what you write is encrypted between your browser and the server.',
      ],
    },
    {
      heading: 'On the server',
      policyLinks: [{ label: 'Where your data is hosted', section: 'privacy-hosting' }],
      paragraphs: [
        'Your entries, titles, drafts and files are stored as you wrote them: Thoughty does not encrypt them itself, and they are not end-to-end encrypted. The people who run your server’s database could technically read them. Only you can read them through Thoughty, unless you share them.',
        'Your personal AI key and your cloud storage connections are encrypted. Your password and your PIN are never stored, only a one-way hash of each, and your sessions and access tokens are kept only as hashes too.',
      ],
    },
    {
      heading: 'The PIN lock',
      paragraphs: [
        'A PIN lock hides diaries and entries behind your PIN in Thoughty and keeps them out of search, emails, AI features and exports while they are locked. It is not encryption: the text stays on the server as it was.',
      ],
    },
    {
      heading: 'What leaves Thoughty',
      policyLinks: [
        { label: 'Every service that receives your data, and what it receives', section: 'privacy-processors' },
        { label: 'How long Thoughty keeps each kind of data', section: 'privacy-retention' },
        { label: 'Requests from authorities', section: 'privacy-authorities' },
      ],
      paragraphs: [
        'Only what you ask for. The text an AI feature needs goes to the AI provider when you use it. The “On this day” and monthly recap emails can show the title and first 200 characters of an entry, and email is not encrypted end to end. Cloud sync and exports go where you send them.',
      ],
    },
  ],
  tips: [
    'Keep a diary away from AI with its **AI** choice in **Manage Diaries**.',
  ],
  limits: [
    'Thoughty keeps no IP address in your account activity, and its request logs hold no entry text.',
  ],
};

export default article;
