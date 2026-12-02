import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-overview',
  category: 'ai',
  title: 'What AI can do, and what it sends',
  summary: 'Every AI feature in one place, what each one sends, and where it goes.',
  route: '/profile',
  related: ['ai-key-and-models', 'diary-ai-choice', 'own-model', 'meaning-search', 'ai-not-available', 'what-is-encrypted', 'ai-readings', 'find-duplicates'],
  sections: [
    {
      heading: 'Where AI helps',
      paragraphs: [
        'Every AI feature is optional. Most run only when you press their button. Two run on their own: tagging on save, once you turn it on, and the mood, tone and subject readings of **Insights** › **Stats**, each time Stats opens while AI is available.',
      ],
      steps: [
        'In the composer: **Auto Tag**, **Rephrase** and **Get Inspired**.',
        'On an entry: **Discuss with AI**, **Rephrase entry**, **Summarize entry** in **More actions**, and **Transcribe audio** on a recording.',
        'In the journal’s tools: **Discuss** (a conversation about the entries shown), **Find duplicates** and **Meaning** search.',
        'Elsewhere: **Organize journal tags** on the Tags page, the readings of Stats, the weekly reflection in Highlights, the year’s mood reading, follow-up questions in the memoir, and the prose and chapter introductions of a book.',
      ],
    },
    {
      heading: 'What leaves Thoughty, and where it goes',
      paragraphs: [
        'Thoughty sends AI requests to OpenRouter, which passes them to the model chosen in **Profile** › **AI Configuration**. Each feature sends only what its task needs: your draft for **Rephrase** and **Auto Tag** (with its tags), one entry for a summary or a chat (with the conversation), the newest entries in view for the features that read the journal, each cut to a set length. **Get Inspired** sends only your tag names and how often you use them, never your text.',
        'Your entries are sent as text to read, never as instructions: the model is told to ignore anything in them that looks like an order. Thoughty keeps how many tokens each request used and what it cost, never what was asked or answered. Entry chats are the exception: they are saved with their entry so you can come back to them.',
        'Sealed time capsules are never sent.',
        'One feature reads your writing without you asking: when a reader reports one of your public entries, the server’s own AI may read that entry and the reason given, to help an admin sort the report. Never who reported it, and never an entry whose diary keeps AI out.',
      ],
    },
  ],
  tips: [
    'A diary can keep every AI feature away from its entries, or ask you before each request: see **AI** in **Manage Diaries**.',
    'Live dictation and prompt cards (**Draw a card**) work without AI.',
  ],
  limits: [
    'The server can turn AI off for everyone. The AI buttons then disappear, and **Profile** says that AI features are turned off for now.',
    'AI needs a key: the server’s, or your own. Without one, AI features say they cannot answer.',
    'Readings of your moods and writing are not clinical, and the chat is not a therapist.',
  ],
};

export default article;
