import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'private-share-links',
  category: 'sharing-and-social',
  title: 'Share an entry with a private link',
  summary: 'Make a link that lets one person read an entry without an account, for as long as you choose, without making it public.',
  route: '/journal',
  related: ['entry-visibility', 'share-as-image', 'book-versions', 'attachments', 'sharing-paused'],
  sections: [
    {
      heading: 'Make a link',
      steps: [
        'On the entry, open **More actions** › **Share privately…**.',
        'Choose when the **Link expires**: in 1, 7 or 30 days, or on a day up to a year ahead.',
        'If you like, set a **View limit**, a **Note for yourself** to tell your links apart, and whether to **Show the mood** and **Show the tags** (both hidden unless you tick them).',
        'Press **Create link**, then **Copy link** and send it. The link is shown only this once.',
      ],
      screenshot: {
        id: 'share-link-dialog',
        alt: 'The Share privately dialog for the entry A slow start: Link expires set to In 7 days, View limit, Note for yourself, Show the mood and Show the tags, the Create link button, and under Active links one link For Mum, expiring May 21, 2026, with 1 of 3 views and a Revoke button.',
        caption: 'The dialog also lists the entry’s active links.',
      },
    },
    {
      heading: 'What the reader sees',
      paragraphs: [
        'A page with the entry’s date, title and text, and its pictures, videos, recordings and files, in their browser’s language and theme. Nothing else of Thoughty, and the entry stays out of the feed.',
      ],
    },
    {
      heading: 'Stop a link',
      paragraphs: [
        'Open **Share privately…** again and press **Revoke** beside the link under **Active links**. It stops working at once.',
      ],
    },
  ],
  limits: [
    'A link stops working when it expires, uses up its views or is revoked, and for good when the entry goes to the recycle bin. The reader then sees “This link is not available”, whatever the reason.',
    'A time capsule cannot be shared while it is sealed, and a locked entry’s links stop opening while it is locked.',
    'You can have up to 100 active links.',
    'While your server has paused sharing, no link can be made and readers see “Sharing is paused”; the links come back as they were.',
  ],
};

export default article;
