import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'markdown',
  category: 'writing',
  title: 'Format with Markdown',
  summary: 'Turn on Markdown for headings, lists, links, task lists and pictures in your text.',
  route: '/journal',
  related: ['composer', 'attachments', 'editing-and-history', 'open-tasks'],
  sections: [
    {
      heading: 'Turn it on',
      steps: [
        'In the composer, press **MD**. Its tooltip says **Markdown enabled** once it is on.',
        'A toolbar appears above the text. Use it, or type the Markdown yourself.',
        'Press **MD** again to go back to plain text.',
      ],
      paragraphs: [
        'Each entry keeps its own format, so you can mix plain and Markdown entries.',
      ],
      screenshot: {
        id: 'markdown-editor',
        alt: 'The composer in Markdown mode, with the formatting toolbar above a text that has a heading, a list and a task list, and the preview beside it.',
        caption: 'The Markdown editor with “Write beside the preview” on: the text on the left, how it will look on the right.',
      },
    },
    {
      heading: 'What you can write',
      steps: [
        '`**bold**` and `*italic*`, or select the text and press `Ctrl+B` or `Ctrl+I`.',
        '`# Heading` for a heading, `- ` for a list, `1. ` for a numbered list.',
        '`- [ ] Call the bike shop` for a task. In the journal, you can tick it without opening the entry.',
        '`[a link](https://example.com)` for a link, and `> ` for a quote.',
      ],
    },
    {
      heading: 'Preview',
      paragraphs: [
        'You start without the preview. The buttons at the right end of the toolbar change that: **Write without the preview**, **Write beside the preview** or **Show only the preview**.',
      ],
    },
  ],
  tips: [
    'The open tasks of all your Markdown entries, and of those of the diaries shared with you, are listed in **Journaling** › **Tasks**.',
    'With pictures attached, the toolbar’s **Insert one of the attached pictures** places one inside your text.',
  ],
  limits: [
    'The editor loads the first time you turn Markdown on. Until it is ready, a plain field stands in and keeps what you type.',
    'Pictures from other websites are not shown: only pictures attached to the entry can be placed in the text.',
  ],
};

export default article;
