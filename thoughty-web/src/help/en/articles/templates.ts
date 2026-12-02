import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'templates',
  category: 'writing',
  title: 'Start from a template or a prompt card',
  summary: 'Fill the composer with a template’s prompts, save your own, give a diary its template, or draw a question to write about.',
  route: '/journal',
  related: ['composer', 'first-entry', 'diaries', 'get-inspired', 'time-capsules', 'link-entries'],
  sections: [
    {
      heading: 'Use a template',
      steps: [
        'In the composer, open **Choose a template** and pick one, such as **Gratitude journal** or **Weekly review**.',
        'Its prompts, tags and format fill the composer. Write under each prompt, then press **Save**.',
      ],
      paragraphs: [
        'Thoughty has thirteen templates of its own, from a daily reflection or a decision note to a dream log or a **Letter to my future self**, written in your language. Once in the composer, the words are yours to change.',
      ],
    },
    {
      heading: 'Save your own',
      steps: [
        'Write the draft you want to reuse: its text, tags, visibility and format.',
        'Press **Save template**, give it a **Template name** (up to 100 characters) and confirm.',
        'It now appears in **Choose a template**. To remove one of yours, pick it there and press **Delete template**.',
      ],
    },
    {
      heading: 'Give a diary its template',
      steps: [
        'Open **Data** › **Manage Diaries** and press **Edit** on the diary, or create a new one.',
        'Pick its **Default template**, or **No template**, and save.',
      ],
      paragraphs: [
        'Picking that diary in the tabs then starts an empty composer from its template, with a quiet line that says so, and so does each new entry after you save. The template only goes into an empty composer: it never replaces what you wrote, and a composer you emptied stays empty.',
      ],
    },
    {
      heading: 'Draw a prompt card',
      steps: [
        'In the composer, press **Draw a card**. A short hand-written question appears.',
        'Pick a **Theme** if you like (gratitude, decisions, people, places or small joys), or keep **All themes**.',
        'Press **Write about this** to put the question in your entry, or **Draw another card**.',
      ],
      screenshot: {
        id: 'prompt-card',
        alt: 'The Prompt cards panel over the composer, with a People card asking to describe a stranger you saw today in three details, the theme menu on All themes, the 59 cards left before the deck is shuffled, and the Write about this and Draw another card buttons.',
        caption: 'A card from the deck, ready to write about.',
      },
      paragraphs: [
        'No card comes back until you have drawn every card of its deck, and the deck follows you to your other devices.',
      ],
    },
  ],
  tips: [
    '**Letter to my future self** also ticks **Seal as a time capsule**, a year ahead.',
    'The welcome page offers a first template when you start, and makes it your default diary’s template.',
  ],
  limits: [
    'Prompt cards need no AI and send nothing but which cards you drew. **Get Inspired**, beside them, asks AI for a question.',
    'A template you saved stays exactly as you wrote it; Thoughty’s own templates follow the language of the app.',
  ],
};

export default article;
