import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-not-available',
  category: 'troubleshooting',
  title: 'AI features are missing or do not answer',
  summary: 'Why an AI button is not there or an AI request is refused: the server’s switch, an admin’s choice for your account, the diary’s choice, the key or the provider.',
  route: '/profile',
  related: ['ai-overview', 'diary-ai-choice', 'ai-key-and-models', 'local-model-problems', 'feature-turned-off'],
  sections: [
    {
      heading: 'The AI buttons are gone everywhere',
      paragraphs: [
        'Your server has turned AI off for everyone. **Profile** › **AI Configuration** then says “AI features are turned off for now. Everything else works as usual, and your AI settings are kept.” Nothing is lost: the buttons come back when AI is on again.',
      ],
    },
    {
      heading: 'AI is off for your account alone',
      paragraphs: [
        '“An admin turned AI features off for your account. Everything else works as usual.” An admin of your server turned AI off for you, for example after unusual use: every AI request is refused, with your own key too, and entries save with the tags you gave them. **AI Configuration** then says **AI turned off for your account**, and your notifications told you when it happened.',
        'Your journal, your sharing and your AI settings are kept. To ask why, write through the Contact page. When AI is back on, your notifications say so and the AI buttons work again.',
      ],
    },
    {
      heading: 'AI works in one diary but not another',
      paragraphs: [
        'Each diary has its own **AI** choice in **Manage Diaries**.',
      ],
      steps: [
        '**Off**: no AI feature reads the diary. A request says “AI is off in this diary. Turn it on in Manage Diaries to use AI here.”',
        '**Ask each time**: a dialog shows what would be sent before each request. “This diary asks before each AI request. Try again to see what would be sent and confirm it.”',
        '**My own model only**: the diary’s AI goes to your own model server. “This diary uses only your own AI model, so Thoughty does not send its text to its AI provider. Reload the page to use your model.”',
      ],
    },
    {
      heading: 'An AI request fails',
      paragraphs: [
        '“No OpenRouter API key is set up. Add one in your profile to use AI features.” Your server has no AI key and you have none: add yours in **AI Configuration**, which then says **Personal key active**.',
        '“OpenRouter rejected this API key.” Your key is wrong or was revoked at OpenRouter: paste a new one, or press **Remove key** to go back to the server’s key.',
        '“The AI service did not answer properly. Try again later.” The provider or the model had a problem: try again in a moment, or pick another model.',
      ],
    },
  ],
  limits: [
    'AI needs something to read: “Write something in the entry first.” or “Tag a few entries first to get inspiration from them.”',
    'Sealed time capsules and locked entries are never sent to AI.',
    'Live dictation and prompt cards (**Draw a card**) need no AI and keep working.',
  ],
};

export default article;
