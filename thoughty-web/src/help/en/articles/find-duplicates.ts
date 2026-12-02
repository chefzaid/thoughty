import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'find-duplicates',
  category: 'ai',
  title: 'Find duplicates and tidy your tags with AI',
  summary: 'Let AI spot entries that say the same thing, and propose a smaller set of tags for your journal. You decide every change.',
  route: '/journal',
  related: ['tags', 'auto-tag', 'import-problems', 'recycle-bin', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Find duplicate entries',
      steps: [
        'In **Journaling** › **Journal**, pick a diary or **All Diaries**, then press **Find duplicates** in the journal’s tools.',
        'AI compares your 40 newest entries and lists the pairs that repeat the same subject and conclusion, each with how confident it is and why.',
        'Press **Open entry** to read one in the journal, or **Delete duplicate entry** to send it to the recycle bin, with **Undo** for 10 seconds.',
      ],
      screenshot: {
        id: 'duplicates-dialog',
        alt: 'The Similar entries dialog: 6 of 6 entries analyzed, one pair at 91% confidence with the reason both plan the same coast trip, then the two entries of May 12 and May 6, each with its open and delete buttons.',
        caption: 'A likely duplicate, with the reason AI gives.',
      },
      paragraphs: [
        'Only matches AI is confident about are listed. When none are, it says **No high-confidence duplicates were found.**',
      ],
    },
    {
      heading: 'Tidy your tags',
      steps: [
        'Open **Data** › **Tags** and press **Organize journal tags**.',
        'AI reads your 300 newest entries and proposes up to 12 tags for them, up to three for each entry, under **Tags proposed**.',
        'Choose the **Tag update mode**: **Replace tags** swaps each entry’s tags for the suggested ones, **Add tags** keeps its tags and adds them.',
        'For each entry, compare its **Current tags** with the **Suggested tags**, tick the entries to change (or **Select all**), then press **Apply selected changes**.',
      ],
      paragraphs: [
        'Nothing changes until you apply, and only on the entries you ticked.',
      ],
    },
  ],
  tips: [
    'Pick one diary first to compare its entries only: with **All Diaries**, the 40 newest of all your diaries are compared.',
    'Duplicates of an import are better left out from the start: keep **Skip duplicate entries** ticked in the import preview.',
  ],
  limits: [
    'Both use AI, so they only show while AI is on. Diaries whose **AI** is **Off**, **Ask each time** or **My own model only** are left out.',
    'Deleting a duplicate is like any delete: the entry waits 30 days in the recycle bin.',
  ],
};

export default article;
