import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'rephrase',
  category: 'ai',
  title: 'Rephrase a draft or an entry',
  summary: 'Fix grammar, polish the style or rewrite a text with AI, and keep the last word.',
  route: '/journal',
  related: ['auto-tag', 'editing-and-history', 'composer', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Fix a draft before saving',
      steps: [
        'Write in the composer, then press **Rephrase**.',
        'Your draft is replaced by the corrected text. It keeps your words and fixes grammar and form only.',
      ],
      paragraphs: [
        'If nothing needed fixing, the composer says so and leaves your text as it was.',
      ],
    },
    {
      heading: 'Rephrase a saved entry',
      steps: [
        'On the entry, press **Rephrase entry** (the sparkles).',
        'Pick **Grammar/form only**, **Slight style improvements** or **Complete rewrite**.',
        'The entry opens in the editor with the new text. Read it, change what you like, then save it, or cancel to keep the entry as it was.',
      ],
    },
    {
      heading: 'Rephrase several entries at once',
      steps: [
        'Press **Select** above the journal list and tick the entries.',
        'Press **Rephrase** in the bar that appears, and pick how much to change.',
        'The entries are rewritten and saved. A notice then counts the entries changed, left as they were and not rephrased.',
      ],
    },
  ],
  tips: [
    'Each saved change keeps the earlier text in the entry’s history, so you can always go back.',
  ],
  limits: [
    'Rephrasing needs some text first.',
    'Entries in a diary whose **AI** is **Off** have no **Rephrase entry**, and a bulk rephrase leaves them unchanged. With **Ask each time**, you see the text before it is sent, and a bulk rephrase skips them.',
  ],
};

export default article;
