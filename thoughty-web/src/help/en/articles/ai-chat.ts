import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-chat',
  category: 'ai',
  title: 'Talk about your entries with AI',
  summary: 'Discuss one entry with AI and come back to the chat later, share that chat under the entry, or ask about many entries at once.',
  route: '/journal',
  related: ['entry-summary', 'meaning-search', 'filters', 'diary-ai-choice', 'entry-visibility', 'likes-and-comments'],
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
      heading: 'Share a chat under its entry',
      steps: [
        'Make the entry public, or share it with selected people.',
        'Open its chat and press **Share under the entry**, under the entry at the top of the chat.',
        'The entry’s readers now see **AI chat shared** under it in their feed. It opens a read-only copy of the chat, which they can like and comment on.',
      ],
      screenshot: {
        id: 'ai-chat-shared',
        alt: 'The window AI chat shared by maya: a note that it is a read-only copy shared on May 14, 2026, maya’s question about the cherry seller, the AI’s answer about small rituals, 3 likes, the Report this AI chat button, and a comment by sam above the Write a comment field.',
        caption: 'A chat maya shared under her entry, as her readers see it.',
      },
      paragraphs: [
        'Readers see the chat as it was when you shared it. What you send the AI afterwards stays with you until you press **Update shared copy**; the likes and comments stay.',
        'The shared chat has exactly the entry’s readers. Once the entry is private again, in the recycle bin or hidden by moderation, the chat is gone for everyone else at once; it comes back if you share the entry again.',
        '**Unshare** takes it away for good, with its likes and comments, once you confirm. You are told of its likes and comments in the bell.',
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
    'A chat in a diary set to **My own model only** is kept in your browser, so it cannot be shared.',
    'Neither is offered for a diary whose **AI** is **Off**. **Discuss** also leaves out diaries set to **Ask each time** or **My own model only**, and a chat in a diary that asks shows each message before it is sent.',
  ],
};

export default article;
