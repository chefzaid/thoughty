import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'auto-tag',
  category: 'ai',
  title: 'Tag entries with AI',
  summary: 'Let AI suggest tags for what you are writing, or tag every new entry when you save it.',
  route: '/journal',
  related: ['tags', 'rephrase', 'ai-key-and-models', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Suggest tags for a draft',
      steps: [
        'Write your entry in the composer.',
        'Press **Auto Tag** beside the tag field.',
        'The suggested tags join the ones you already picked. Remove any you do not want before you save.',
      ],
      paragraphs: [
        'The AI reads the draft and the tags it already has, and suggests tags for what the entry is about and what it means to you.',
      ],
    },
    {
      heading: 'Tag every entry when you save it',
      steps: [
        'Open **Profile** › **AI Configuration**.',
        'Set **Automatic Tag Limit** to the most tags AI may add to an entry, up to 10.',
        'Press **Save Changes** at the bottom of the page.',
      ],
      paragraphs: [
        'From then on, each entry you save gets up to that many tags from AI. At 0, the default, nothing is tagged on save, and **Auto Tag** suggests up to 5 tags.',
      ],
    },
  ],
  tips: [
    '**Organize journal tags** on the Tags page goes further: it proposes a compact set of tags for your 300 newest entries, and you review every change before it is applied.',
  ],
  limits: [
    '**Auto Tag** needs some text first.',
    'In a diary whose **AI** is **Off** or **Ask each time**, entries are not tagged on save. With **Ask each time**, **Auto Tag** first shows what it would send.',
    'In a diary on **My own model only**, tagging on save runs in your browser after the entry is saved, so only while Thoughty is open.',
  ],
};

export default article;
