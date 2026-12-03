import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'dictation',
  category: 'writing',
  title: 'Dictate instead of typing',
  summary: 'Speak, and your words are written where the cursor is.',
  route: '/journal',
  related: ['composer', 'focus-mode', 'attachments', 'own-model'],
  sections: [
    {
      heading: 'Start dictating',
      steps: [
        'Click in the text where the words should go.',
        'Press **Dictate** (the microphone) next to the focus mode button.',
        'The first time, a short note explains where your voice goes. Press **Start dictating**.',
        'Speak. Your words appear at the cursor. Words still being recognized show in grey under the field.',
        'Press **Dictate** again, or `Esc`, to stop.',
      ],
      screenshot: {
        id: 'dictation-notice',
        alt: 'The note shown before the first dictation, saying the browser turns speech into text and may send the audio to its maker, with the Start dictating and Cancel buttons.',
        caption: 'The note shown before your first dictation in a browser.',
      },
    },
    {
      heading: 'Where it works',
      paragraphs: [
        'Dictation is in the composer, the entry editor and focus mode, in plain text and in Markdown.',
        'It listens in the app’s language: English, French or Spanish.',
      ],
    },
  ],
  tips: [
    'Select some text before you dictate to replace it.',
    'Dictation never starts by itself. The browser may stop it after a silence: press **Dictate** to go on.',
  ],
  limits: [
    'Dictation uses your browser’s own speech recognition. It works in Chrome, Edge and Safari, not in Firefox; the button is not shown where it cannot work.',
    'It needs no AI key and sends nothing to Thoughty, but the browser may send the audio to its maker’s speech service (Chrome sends it to Google).',
    'If the microphone is refused, allow it for this site in your browser’s settings.',
  ],
};

export default article;
