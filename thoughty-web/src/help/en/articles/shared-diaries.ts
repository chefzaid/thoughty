import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'shared-diaries',
  category: 'diaries-and-tags',
  title: 'Write a diary together',
  summary: 'Share a diary with writers you follow and who follow you: everyone writes in it, and each entry keeps who wrote it.',
  route: '/diaries',
  related: ['diaries', 'editing-and-history', 'search-entries', 'meaning-search', 'calendar-view', 'highlights', 'read-like-a-book', 'tags', 'recycle-bin', 'mute-and-block', 'download-your-data', 'delete-account'],
  sections: [
    {
      heading: 'Share one of your diaries',
      steps: [
        'Open **Data** › **Manage Diaries**.',
        'On the diary, press **Share** (the two people).',
        'Under **Writer to invite**, choose a writer and press **Invite**. Only writers who follow you and whom you follow are offered.',
        'The writer is told in their notifications and in **Manage Diaries**, and chooses **Accept** or **Decline**. Until then they show as **Invited**.',
      ],
      paragraphs: [
        'A diary holds 20 writers at most, you and the invites waiting included.',
      ],
      screenshot: {
        id: 'shared-diary-members',
        alt: 'Manage Diaries with the Garden diary’s writers open: robin (you) as Owner, maya as Co-writer and sam as Invited, with the Remove and Cancel invite buttons and the Writer to invite list.',
        caption: 'A diary’s writers, and the invite waiting for an answer.',
      },
    },
    {
      heading: 'Write together',
      paragraphs: [
        'A shared diary shows in every member’s diary tabs, marked with two people. Its entries are those of every member, each showing who wrote it.',
        'Every member can write, edit, delete and restore any entry of the diary, and add or remove its pictures and recordings. Each entry keeps who wrote it, and its **History** shows who made each change.',
        'A picture or recording you add to another member’s entry becomes part of that entry: it belongs to its writer, like the words you add, and stays with the entry.',
        'While your journal is open, the entries other members write, change or delete show at once, without reloading the page.',
        'Only the writer of an entry decides who reads it: another member’s edit keeps it private, public or shared with the same people. The place it was written, its reminder, its share links and the AI on it stay its writer’s too.',
      ],
      screenshot: {
        id: 'shared-diary-journal',
        alt: 'Two entries of the shared Garden diary in the journal, one written by maya and one written by you, each with its writer’s picture and name.',
        caption: 'Each entry of a shared diary shows who wrote it.',
      },
    },
    {
      heading: 'Find and link the shared entries',
      paragraphs: [
        '**All Diaries**, the word search, the **Meaning** search and the calendar hold the entries of the diaries shared with you, each showing who wrote it.',
        'A link to an entry of a shared diary opens it in that diary.',
        'Each writer numbers their own entries of a day. To link to another member’s entry, add their name: `[[2026-11-21#1@maya]]`. **Write a reply** on their entry writes it for you, and the entry’s **Backlinks** list the members’ entries that link to it.',
      ],
    },
    {
      heading: 'Reread and tick off together',
      paragraphs: [
        '**Highlights** (its **Random Thought** and **On This Day**), the gentle rereads after a hard day, the reader, **Random entry** and **Journaling** › **Tasks** hold the entries of the diaries shared with you too, each showing who wrote it. Their capsules, reminders and people stay each writer’s own.',
        'Any member can tick off any task of a shared diary, from **Tasks** or from the entry itself. **Tasks** lists the diaries shared with you among its tabs.',
        'In **Data** › **Tags**, each tag also counts the entries of your co-writers that carry it. Renaming or deleting a tag changes only your own entries: your co-writers’ entries keep their tags, each writer’s own. A tag only your co-writers use cannot be renamed or deleted there, though you can still give it a color and a category, or change it on an entry.',
      ],
    },
    {
      heading: 'Remove a writer or leave a diary',
      paragraphs: [
        'The owner can **Cancel invite** or **Remove** a co-writer. The entries that writer wrote stay in the diary, as the owner’s, and become private.',
        'A co-writer leaves from **Shared with you** in **Manage Diaries** with **Leave**. Their entries stay in the diary, which belongs to its owner, and they no longer see them: press **Export my entries** first to keep a copy.',
      ],
    },
  ],
  tips: [
    'Your other diaries show only what you wrote, and so do your stats, streak, goals, books and exports.',
    'Another member’s locked entries and sealed time capsules never show to you, nor do the entries of a writer either of you blocked.',
    'A deleted entry of a shared diary waits in the recycle bin of every member, who can restore it.',
  ],
  limits: [
    'Your default diary, a locked diary and your memoir’s diary cannot be shared, and a shared diary cannot be locked or made your default.',
    'Blocking a writer takes them out of your diaries and you out of theirs.',
    'The **Meaning** search sends another member’s entries to the AI only with Thoughty’s own key, never with an OpenRouter key of your own.',
    'When the owner deletes the diary or their account, each co-writer’s entries go to that co-writer’s default diary.',
  ],
};

export default article;
