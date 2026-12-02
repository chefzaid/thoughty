import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'composer',
  category: 'writing',
  title: 'The composer, field by field',
  summary: 'Everything the writing box at the top of the journal can hold, and what each button does.',
  route: '/journal',
  related: ['first-entry', 'markdown', 'attachments', 'focus-mode', 'moods', 'time-capsules', 'get-inspired', 'offline', 'templates', 'quick-capture', 'places', 'link-entries'],
  sections: [
    {
      heading: 'The fields',
      paragraphs: [
        'Only the text and a tag are needed. Everything else is optional.',
      ],
      steps: [
        '**Choose a template** fills the composer with a template’s prompts. **Save template** keeps what you wrote as a template of your own.',
        '**Title (optional)**: one line, up to 200 characters.',
        '**What\'s on your mind?**: your text. The box grows as you write.',
        '**Mood (optional)**: from **Very low** to **Very good**, and **Feelings (optional)**: up to ten words, picked from the list or typed.',
        'The date, which is today unless you change it, and a time of day. **Now** fills in the current time.',
        '**tags...**: type a tag and press `Enter`. Tags you used before are suggested as you type.',
      ],
      screenshot: {
        id: 'composer-overview',
        alt: 'The composer with a template menu, a title, the entry text, the mood buttons from Very low to Very good, the date, time and tag fields, and the row of buttons ending with Save.',
        caption: 'The composer, with a title, a mood and a tag filled in.',
      },
    },
    {
      heading: 'The buttons',
      steps: [
        '**MD** switches between plain text and Markdown.',
        '**Write in focus mode** opens a full-screen editor.',
        '**Dictate** writes what you say, in browsers that support it.',
        '**Attach files** adds pictures, recordings, videos, PDFs and text files.',
        '**Also in…** shows the new entry in other diaries too, beside the one you write in.',
        'The lock button sets who can read the entry: **Private**, or **Public** when public sharing is on.',
        'The button with two people, **Share with selected people**, lets only the approved followers you choose read it.',
        '**Draw a card** deals a hand-written question to write about. It needs no AI.',
        '**Save** adds the entry to your journal.',
      ],
    },
    {
      heading: 'Your draft is kept',
      paragraphs: [
        'While you type, the composer saves your draft. A small note next to **Save** says **Draft saved**.',
        'Open Thoughty on another device and an empty composer offers to continue your draft, with **Continue** or **Discard**.',
      ],
    },
  ],
  tips: [
    'Write `[[2026-05-12]]` to link to the entries of another day, `[[2026-05-12#1@maya]]` for a co-writer’s entry in a shared diary, and `@name` to mention someone.',
    '**Seal as a time capsule** hides the entry until a day you choose, then emails it to you.',
    'With **Places on entries** on in **Profile** › **Appearance**, a **Place** field joins the composer.',
  ],
  limits: [
    '**Auto Tag**, **Rephrase** and **Get Inspired** use AI. They only appear while AI is on for the server and for the diary you write in.',
    'The draft keeps the text, title, tags, format, mood and feelings. The date, time, visibility and files stay on the device you used.',
  ],
};

export default article;
