import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'open-tasks',
  category: 'writing',
  title: 'Keep track of your tasks',
  summary: 'Write tasks in your Markdown entries, tick them in the journal, and see every task still to do on one page.',
  route: '/tasks',
  related: ['markdown', 'link-entries', 'shared-diaries', 'import-google-keep', 'privacy-blur'],
  sections: [
    {
      heading: 'Write a task',
      steps: [
        'Turn on Markdown in the composer with **MD**.',
        'Start a line with `- [ ]` and write the task, such as `- [ ] Call the bike shop`.',
        'Save the entry. In the journal, each task is a box you can tick without opening the editor.',
      ],
    },
    {
      heading: 'See every open task',
      steps: [
        'Open **Journaling** › **Tasks**.',
        'Pick a diary in the tabs, or **All Diaries**. Each entry’s open tasks are listed under its date and title, the newest entries first.',
        'Tick a task when it is done: its entry is ticked too, and it stays on the page, done, until you leave, so a slip can be unticked at once.',
        '**Open the entry** takes you to the entry in your journal.',
      ],
      screenshot: {
        id: 'open-tasks',
        alt: 'The Open tasks page: the notice Ticked off: Plan the coast trip, the count of 2 open tasks, then Call the bike shop under A slow start, and the tasks of the Weekend plan, the first one ticked and struck through, each entry with Open the entry.',
        caption: 'Every task still to do, grouped by entry.',
      },
    },
  ],
  tips: [
    'Ticking a task is a change to its entry, kept in the entry’s history like any other.',
    'Archived entries still count: their tasks are still to do.',
    'In a shared diary, any member can tick any task.',
  ],
  limits: [
    'Only Markdown entries have tasks. Lines in a code block, sealed time capsules and the recycle bin are left out.',
    'The page shows 50 tasks at a time, with **Next** and **Previous**.',
    'If the entry changed on another device since the page opened, the tick is refused and the list is read again, so the wrong line is never ticked.',
    'Quiet mode hides the count of open tasks.',
  ],
};

export default article;
