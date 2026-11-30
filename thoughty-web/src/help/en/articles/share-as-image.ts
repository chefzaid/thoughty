import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-as-image',
  category: 'sharing-and-social',
  title: 'Share an entry as an image',
  summary: 'Turn an entry, or a few lines of it, into a picture to post elsewhere.',
  route: '/journal',
  related: ['private-share-links', 'entry-visibility', 'the-feed'],
  sections: [
    {
      heading: 'Make the picture',
      steps: [
        'On the entry, open **More actions** › **Share as image**. On your own entries in the feed, press **Share as image** under the entry.',
        'Trim the **Text on the card** to the excerpt you want, or keep the whole entry. **Use the whole entry** puts it all back.',
        'Choose whether to **Show the title**, and the “— Thoughty” mark.',
        'Pick the **Colors** (**Light**, **Dark** or **Violet**) and the **Size** (**Square** or **Portrait**).',
        'Press **Download PNG**, **Copy image**, or **Share…** where your device can share.',
      ],
      screenshot: {
        id: 'share-image-dialog',
        alt: 'The Share as image dialog: a square light card quoting Walk by the river with its date, May 13, 2026, and the Thoughty mark, beside the Text on the card field, Show the title, the Thoughty mark, Colors and Size, and the Close, Copy image and Download PNG buttons.',
        caption: 'Select some text in the entry first, and the card starts with it.',
      },
    },
  ],
  tips: [
    'If the entry names people, Thoughty offers to replace their names on the card before it leaves the dialog. Only the card’s text changes, not the entry.',
  ],
  limits: [
    'The picture is drawn in your browser: nothing is sent to Thoughty or anywhere else.',
    'Anyone who sees the picture can read its text, even when the entry is private.',
  ],
};

export default article;
