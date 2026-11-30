import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diary-ai-choice',
  category: 'ai',
  title: 'Keep a diary away from AI',
  summary: 'Choose, diary by diary, whether AI may read it, must ask you first, or uses only your own model.',
  route: '/diaries',
  related: ['diaries', 'own-model', 'ai-overview', 'ai-chat', 'ai-not-available'],
  sections: [
    {
      heading: 'Choose the AI setting of a diary',
      steps: [
        'Open **Data** › **Manage Diaries**.',
        'Press **Edit** (the pencil) on the diary, or start a new one.',
        'Pick its **AI** choice: **On**, **Off**, **Ask each time** or **My own model only**.',
        'Press **Save**. The diary’s card then says what its choice means.',
      ],
    },
    {
      heading: 'What each choice does',
      paragraphs: [
        '**On**, the default: the AI features can read the diary when you use them.',
        '**Off**: no AI feature reads its entries, their tags or their recordings. The AI buttons leave its composer and entries, and the features that read your whole journal leave it out.',
        '**Ask each time**: an AI action on one entry or draft first shows exactly what would be sent and to which model, and sends nothing until you press **Send**. In a chat, each message is shown. The features that read many entries at once leave the diary out, since they have no single text to show you.',
        '**My own model only**: the diary’s AI goes from your browser to a model server you run, and Thoughty’s AI never reads it. See the article on your own model.',
      ],
      screenshot: {
        id: 'ai-consent-dialog',
        alt: 'The Send this to the AI? dialog showing the draft about a long day at work and a walk by the river, a line saying it goes to OpenRouter for the model openai/gpt-4o-mini, and the Cancel and Send buttons.',
        caption: 'A diary that asks each time: the exact text, and where it would go.',
      },
    },
  ],
  tips: [
    'With **All Diaries** shown, the features that read your journal say when diaries were left out because of their AI choice.',
    'An entry you move to another diary follows that diary’s choice.',
  ],
  limits: [
    'The server checks the choice too, and refuses an AI request about an entry of a diary that keeps AI out.',
    'It decides what AI may read. It does not encrypt anything: use a PIN lock to hide entries from view.',
  ],
};

export default article;
