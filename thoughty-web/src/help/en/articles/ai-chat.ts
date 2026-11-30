import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-chat',
  category: 'ai',
  title: 'Talk about your entries with AI',
  summary: 'Discuss one entry with AI and come back to the chat later, or ask about many entries at once.',
  route: '/journal',
  related: ['entry-summary', 'meaning-search', 'filters', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Discuss one entry',
      steps: [
        'On the entry, press **Discuss this entry** (the speech bubble), then **With AI**. When sharing is off, the button opens the chat at once.',
        'Ask something in **Message to the AI**, such as what stands out, and press `Enter`.',
        'Close the dialog when you are done. The chat is saved with the entry, and opens where you left it next time.',
      ],
      screenshot: {
        id: 'ai-entry-chat',
        alt: 'The AI Chat dialog with the entry Walk by the river at the top, a question asking why the walk felt so good, and the AI’s answer about slowing down and the light on the water.',
        caption: 'A chat about one entry, saved with it.',
      },
      paragraphs: [
        '**Export Chat** downloads the entry and the whole conversation as a text file, in your language.',
      ],
    },
    {
      heading: 'Discuss the entries you are looking at',
      steps: [
        'In the journal, set the diary, search and filters you want, such as one tag or a life era.',
        'Press **Discuss** in the journal’s tools, beside **Read**.',
        'If you like, narrow it under **Only entries dated**, **From** one day **To** another.',
        'Ask about themes, changes or patterns. Each answer says how many entries it read and lists the **Entries cited**, which open in the reader.',
      ],
      paragraphs: [
        'This conversation is not saved: it lasts while the journal stays open with the same filters. **New conversation** starts again, and lets you change the dates.',
      ],
    },
  ],
  tips: [
    'The AI is a companion, not a therapist. If you write about being in danger, it says it is an AI and points you to people who can help, and Thoughty shows crisis lines beside the chat as soon as your words call for them.',
  ],
  limits: [
    'One entry’s chat sends the entry and the conversation so far. **Discuss** sends up to your 50 newest matching entries, each cut to 1,500 characters.',
    'Sealed time capsules, the recycle bin and locked entries (unless unlocked) are never read.',
    'Neither is offered for a diary whose **AI** is **Off**. **Discuss** also leaves out diaries set to **Ask each time** or **My own model only**, and a chat in a diary that asks shows each message before it is sent.',
  ],
};

export default article;
