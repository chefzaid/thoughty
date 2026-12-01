import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'attachments',
  category: 'writing',
  title: 'Add photos and files',
  summary: 'Attach pictures, recordings, videos, PDFs and text files to an entry.',
  route: '/journal',
  related: ['composer', 'markdown', 'editing-and-history', 'own-model'],
  sections: [
    {
      heading: 'Attach a file',
      steps: [
        'In the composer, press **Attach files** (the paperclip).',
        'Choose one or more files. Each one shows as a card under the text.',
        'Press **Save**. The files are uploaded with the entry.',
      ],
      paragraphs: [
        'To take a file off before saving, hover its card (or tab to it) and press the × in its corner.',
      ],
      screenshot: {
        id: 'attachments-composer',
        alt: 'The composer with two attached files shown as cards under the text: a picture of a vegetable patch and a text file with a list of seeds.',
        caption: 'Attached files wait under the text until you save.',
      },
    },
    {
      heading: 'What you can attach',
      steps: [
        'Pictures, audio recordings, PDFs and plain text files, up to 5 MB each (your server’s admins may set another size: Thoughty names the one in effect when it turns a file away).',
        'Videos in MP4, WebM or QuickTime (`.mov`), up to 50 MB each, or the size your server’s admins set.',
      ],
      paragraphs: [
        'A file of another type, or one that is too large, is not attached. The form says which file and why, next to the button.',
      ],
    },
    {
      heading: 'Pictures in the text',
      paragraphs: [
        'In a Markdown entry, a picture can sit inside your text instead of below it. Press **Insert in text** on its card, add a short description for people who cannot see it, and confirm.',
      ],
    },
  ],
  tips: [
    'Click a card to preview the file.',
    'A video shows a still picture of itself. The video only loads when you press play.',
  ],
  limits: [
    'Files are private: they never show in the public feed, even on a public entry.',
    '**Transcribe audio** turns a recording into text with AI, so it only appears while AI is on.',
  ],
};

export default article;
