import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-readings',
  category: 'ai',
  title: 'The AI readings in your stats',
  summary: 'What Tone and Mood, Subjects Discussed and Writing Tendencies tell you, what they send, and the Connections that need no AI.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'ai-overview', 'diary-ai-choice', 'records-and-habits'],
  sections: [
    {
      heading: 'Tone and mood, and subjects',
      paragraphs: [
        'At the end of **Insights** › **Stats**, two readings come on their own each time the page opens while AI is available, for the diary picked at the top or for **All Diaries**.',
        'They read your 40 newest entries of the diary shown. The mood here is AI’s reading of your words, apart from the moods you record yourself (**Recorded moods**, which needs no AI).',
      ],
      steps: [
        '**Tone and Mood**: the **Dominant Mood** and **Dominant Tone** of your recent entries, a sentence that sums them up, the **Mood Mix** and **Tone Mix** behind them, and how many entries were read.',
        '**Subjects Discussed**: the subjects that keep coming back in your recent entries, grouped, with how many entries were read.',
      ],
      screenshot: {
        id: 'stats-ai-readings',
        alt: 'The Tone and Mood card with Content as the dominant mood and Reflective as the dominant tone, a sentence about them and their mix as bars, above the Subjects Discussed card listing The Garden, Walks, Travel Plans and Work, each with how many of the 5 analyzed entries.',
        caption: 'What AI read in your 40 newest entries.',
      },
    },
    {
      heading: 'Writing tendencies',
      steps: [
        'Under **Writing Tendencies**, pick a period with **From** and **To**.',
        'Press **Analyze**. A short summary comes back with a few tendencies, each with a score and what it rests on, and the entries and words counted.',
      ],
      paragraphs: [
        'This one never sends your entries: Thoughty counts words and subjects on the server, and AI receives only those numbers.',
      ],
    },
    {
      heading: 'Connections, without AI',
      paragraphs: [
        '**Connections** shows the **Related entries** and the **Tag network**: the entries and tags most often found together, from the tags they share. It is worked out by Thoughty itself, and works with AI off.',
      ],
    },
  ],
  tips: [
    'Pick one diary at the top of Stats to read only that part of your life.',
  ],
  limits: [
    'The readings are not clinical: they reflect patterns in your writing, not who you are, and give no diagnosis.',
    'Diaries whose **AI** is **Off**, **Ask each time** or **My own model only** are left out, and the readings say so. Locked entries and sealed time capsules are never read.',
    'The readings are not shown while AI is off on your server or for your account. With quiet mode on, they stay.',
  ],
};

export default article;
