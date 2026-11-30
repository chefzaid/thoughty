import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-google-keep',
  category: 'import-and-export',
  title: 'Import Google Keep notes',
  summary: 'Bring your Keep notes over from Google Takeout, with their labels, checklists and pictures.',
  route: '/import-export?section=import',
  related: ['import-day-one', 'import-daily-notes', 'tags'],
  sections: [
    {
      heading: 'Import from Google Takeout',
      steps: [
        'On Google Takeout, export Keep. You get a `.zip`.',
        'In the journal, pick the diary the notes should go into, then open **Data** › **Import/Export** and press **Import**.',
        'Under **From another app**, choose **Google Keep** and press **Choose an export**.',
        'Check what was found, then press **Start the import**.',
      ],
    },
    {
      heading: 'How notes become entries',
      paragraphs: [
        'Each note becomes a private Markdown entry on the day and at the time you created it. Its title stays its title, its labels become tags, and its checklist becomes a task list, so open items show among your tasks.',
        'Its pictures come at the top of the entry, and its recordings are attached. An archived note stays archived, and a pinned one is pinned while your pinned-entry limit leaves room.',
      ],
    },
  ],
  tips: [
    'Importing the same Takeout again skips the notes already imported.',
  ],
  limits: [
    'Notes in Keep’s bin are left out and counted, as are empty or unreadable notes.',
    'The note’s colour is not kept, and Keep’s `.3gp` voice notes cannot be kept.',
    'A Takeout split into several ZIPs is imported one ZIP at a time.',
  ],
};

export default article;
