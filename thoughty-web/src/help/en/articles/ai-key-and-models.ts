import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-key-and-models',
  category: 'ai',
  title: 'Use your own key and choose models',
  summary: 'Use the server’s AI key or your own OpenRouter key, follow what it costs, and pick a model for each task.',
  route: '/profile',
  related: ['ai-overview', 'own-model', 'auto-tag', 'diary-ai-choice'],
  sections: [
    {
      heading: 'The server’s key or yours',
      paragraphs: [
        'Under **OpenRouter API key**, a line says which key your AI requests use: **Using the server key** when your server provides one, **Personal key active** when you added yours, or **No API key available**.',
      ],
      steps: [
        'Make a key on OpenRouter’s site (the **OpenRouter keys** link opens it).',
        'Paste it in the key field and press **Save key**.',
        'From then on, all your AI requests use your key and are billed to your OpenRouter account. **Remove key** goes back to the server’s key.',
      ],
      screenshot: {
        id: 'ai-configuration',
        alt: 'The AI Configuration section: the OpenRouter API key field with Using the server key, the Model openai/gpt-4o-mini, the Automatic Tag Limit at 0, and the task-specific models, each on Use default model.',
        caption: 'AI Configuration, with the server’s key in use.',
      },
    },
    {
      heading: 'Follow your usage',
      paragraphs: [
        'With your own key, the **Usage dashboard** shows the tokens, requests and cost of your Thoughty activity over the last 30 days, in all and **By task** (such as **Tags**, **Chat** or **Summaries**), and what your key has spent at OpenRouter.',
        'Calls made before Thoughty recorded each call’s task show as **Not recorded**.',
      ],
    },
    {
      heading: 'Pick the models',
      steps: [
        'Choose the default **Model** from the list, or type its name.',
        'Under **Task-specific models**, pick another model for a task if you like: tags, writing fixes, the entry chat, tone analysis, summaries, Get Inspired or book weaving. **Use default model** keeps the default.',
        'Press **Save Changes** at the bottom of the page.',
      ],
    },
  ],
  tips: [
    'A smaller model is cheaper and faster for tags and writing fixes; keep a stronger one for chats and books.',
  ],
  limits: [
    'Your key is checked with OpenRouter before it is kept, stored encrypted and only ever shown by its last characters. It is not in your data download.',
    'The usage dashboard needs your own key.',
  ],
};

export default article;
