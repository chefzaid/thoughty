import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'download-your-data',
  category: 'import-and-export',
  title: 'Download all your data',
  summary: 'Get everything Thoughty keeps about you in one JSON file, and know what it leaves out.',
  route: '/profile',
  related: ['export-entries', 'recycle-bin', 'ai-key-and-models', 'delete-account', 'what-is-encrypted', 'shared-diaries'],
  sections: [
    {
      heading: 'Download it',
      steps: [
        'Open **Profile** and find the **Privacy** section.',
        'Press **Download My Data**. A JSON file is saved to your device.',
      ],
    },
    {
      heading: 'What it holds',
      policyLinks: [
        { label: 'What Thoughty stores', section: 'privacy-data' },
        { label: 'What stays in your browser', section: 'privacy-device' },
      ],
      paragraphs: [
        'Your entries, including those in the recycle bin and sealed time capsules, their earlier versions, the details of your files, your settings, your diaries and tags, your memoir, people, life eras, saved searches, imported calendar events, your composer draft, the private links you made, your chats with the AI about your entries, your social data (the AI chats you shared under your entries among it) and the past year of account activity.',
      ],
    },
    {
      heading: 'What it leaves out',
      paragraphs: [
        'Your password, sessions and tokens, your personal AI key, your cloud connections, and the AI chats of a diary set to **My own model only**, which stay in your browser. The files themselves are not in it, only their details: export a **Markdown folder with attachments (.zip)** to get them.',
      ],
    },
  ],
  tips: [
    'Downloading your data shows in your account activity.',
    'It lists the shared diaries you own or write in, and holds the entries you wrote there; another member’s entries are theirs.',
  ],
  limits: [
    'It is a file to keep or to read, not one to import: to move your entries, use an export.',
  ],
};

export default article;
