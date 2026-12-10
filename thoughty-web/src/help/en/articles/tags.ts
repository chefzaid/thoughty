import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'tags',
  category: 'diaries-and-tags',
  title: 'Organize with tags',
  summary: 'Tag entries as you write, then rename, color, group or delete tags in one place.',
  route: '/tags',
  related: ['diaries', 'first-entry', 'composer', 'filters', 'auto-tag', 'find-duplicates'],
  sections: [
    {
      heading: 'Tag an entry',
      steps: [
        'In the composer or the entry editor, click in **tags...**.',
        'Type a tag. Tags you already use are suggested: pick one with the arrow keys and `Enter`, or press `Enter` to add a new one.',
        'Add as many as you need. Press the × on a tag to take it off.',
      ],
    },
    {
      heading: 'Manage your tags',
      steps: [
        'Open **Data** › **Tags**. Each tag shows how many entries carry it.',
        'Change its **Name** to rename it on every entry, give it a **Category** (such as Work or Health) and a **Color**.',
        'Press **Save Changes**.',
      ],
      paragraphs: [
        '**Reset** puts a tag’s color and category back. **Delete tag** removes the tag from all its entries, after you confirm. The entries themselves are kept.',
        'To prepare a tag before using it, type it under **New tag** and press **Add tag**.',
        'With a shared diary, each tag also counts your co-writers’ entries. Renaming or deleting a tag changes only your own entries; a tag only your co-writers use is theirs to rename or delete.',
        'With Life tracking on, your log items take the same tags: each tag counts them too, and renaming or deleting it changes them with your entries.',
      ],
      screenshot: {
        id: 'tags-page',
        alt: 'The Tags page with the New tag field and, under Tag Organization, each tag with its entry count and its Name, Category and Color fields.',
        caption: 'The Tags page. Changes apply to all your entries.',
      },
    },
  ],
  tips: [
    'In the journal, **Filter by tags...** shows only the entries with the tags you pick.',
    '**Organize journal tags** asks AI to suggest a smaller set of tags for your whole journal. You review every change before anything is saved.',
  ],
  limits: [
    'An entry needs at least one tag, unless automatic tagging is on.',
    '**Organize journal tags** uses AI, so it only works while AI is on.',
  ],
};

export default article;
