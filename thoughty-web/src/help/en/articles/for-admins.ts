import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'for-admins',
  category: 'moderation',
  title: 'For admins: moderation, AI and app settings',
  summary: 'Decide on reported entries, lift a restriction, choose the AI model of each task, watch AI usage, turn AI off for a writer, and post an announcement, make Thoughty read-only or change its limits.',
  route: '/admin/moderation',
  related: ['report-an-entry', 'moderation-decisions', 'appeal-a-decision', 'ai-not-available', 'read-only-maintenance'],
  sections: [
    {
      heading: 'The reports',
      paragraphs: [
        'Admins find the **Admin** menu in the navigation. **Admin** › **Moderation** lists the entries with open reports, the most severe first, each with its text and writer, the **Reasons given**, how many readers reported it, the **AI pre-check** for each report and the readers’ notes, never who reported.',
      ],
      screenshot: {
        id: 'moderation-page',
        alt: 'A reported entry by ines: Low severity, Reported by 2 readers, Public; its text; Reasons given (Spam: 2); the AI pre-check of each report, one not checked; a note from a reader; and the Decision with Uphold the reports chosen, Reason the writer is told, the Actions and the Uphold button.',
        caption: 'One reported entry, ready for a decision.',
      },
    },
    {
      heading: 'Decide',
      steps: [
        'Choose **Dismiss the reports**, or **Uphold the reports**.',
        'To uphold them, pick the **Reason the writer is told** and one or more actions: **Ask the writer to make it private** by a date, hide or remove it **In the feed**, **Suspend the writer from sharing** until a date, or **Ban the writer from sharing for good**.',
        'Press **Uphold** or **Dismiss**.',
      ],
      paragraphs: [
        'Every decision is logged with the admin who took it, and the writer is told in their bell.',
      ],
    },
    {
      heading: 'Lift a restriction',
      steps: [
        'Under **Restricted writers**, find the writer.',
        'Press **Lift restriction** and write why, for example an upheld appeal. The note stays in the moderation log, for admins alone.',
      ],
      paragraphs: [
        'The writer may share again at once and is told so. Entries moderation hid or removed stay hidden.',
      ],
    },
    {
      heading: 'Choose the AI model of each task',
      paragraphs: [
        '**Admin** › **AI models** lists each AI task, what it is used for, the model it runs with for writers who chose none of their own, and where that model comes from: an **Admin override**, the server’s setting, or the **Built-in default**.',
      ],
      steps: [
        'Type the model’s OpenRouter id in the task’s field, such as `openai/gpt-4o-mini`, and press **Save**.',
        'To go back to the server’s setting, press **Clear override**.',
      ],
      screenshot: {
        id: 'admin-ai-models',
        alt: 'The Chat task on the AI models page: Admin override; used for the chat about an entry and about several entries; In effect anthropic/claude-3.5-haiku, set by owner, with the server’s openai/gpt-4o-mini without it; a note that a writer’s own model comes first; the model field with Save and Clear override.',
        caption: 'A task whose model an admin chose.',
      },
    },
    {
      heading: 'Watch AI usage',
      paragraphs: [
        '**Admin** › **AI usage** shows the AI calls, tokens and cost of the last 7, 30 or 90 days, by model, by task (such as **Tags**, **Chat** or **Report pre-check**), by key (the server’s, or the writers’ own) and for the writers who used the most tokens, named by username and id only, never by anything they wrote.',
        'The cost is the one the AI provider reported. Calls made before Thoughty recorded each call’s task show as **Not recorded**. The report pre-check runs on the server’s key for no writer, so it counts by model, by task and by key, never among the writers.',
      ],
      screenshot: {
        id: 'admin-ai-usage',
        alt: 'The AI usage page for the last 30 days: totals of AI calls, prompt tokens, answer tokens and cost, then the table By model with two models and the table By task with Tags, Chat, Rephrasing, Summaries, Tone and mood, Report pre-check and Not recorded, each with its calls, tokens and cost.',
        caption: 'Thirty days of AI usage, by model and by task.',
      },
    },
    {
      heading: 'Turn AI off for a writer',
      steps: [
        'Open **Admin** › **AI access**. Under **Find a writer**, type their username or id and press **Find**, or follow their name from **Top writers by tokens** on the usage page.',
        'Press **Turn AI off** and write why. The note stays in the admin log, for admins alone.',
        'To give it back, press **Turn AI back on** beside them under **Writers with AI off**, again with a note.',
      ],
      paragraphs: [
        'Their AI requests are refused at once, with their own key too, and their entries save without AI tags. They are told in their bell, never by whom or why. Every change is logged with the admin who made it.',
      ],
      screenshot: {
        id: 'admin-ai-access',
        alt: 'Writers with AI off on the AI access page: maya, AI off since a date, with the admin’s note, and the Turn AI back on button.',
        caption: 'A writer whose AI an admin turned off.',
      },
    },
    {
      heading: 'Post an announcement',
      paragraphs: [
        '**Admin** › **App settings** holds what every writer sees and may do. Under **Announcement**, write a short message in English, French or Spanish, or in several, choose **Information** or **Warning**, and an optional end. The **Preview** shows it as writers in each language see it: a writer whose language is left empty reads the English, else another language written.',
      ],
      steps: [
        'Press **Publish**. Every signed-in writer sees it at the top of the app until they dismiss it, its end passes, or you press **Unpublish**.',
        'Publishing again replaces it, and shows it again to writers who dismissed the one before.',
      ],
    },
    {
      heading: 'Make Thoughty read-only',
      paragraphs: [
        'During a database migration, press **Make Thoughty read-only** under **Read-only maintenance**, with an optional message such as when it should end. Writers can still sign in, read and download, but every save is refused, a banner tells them so, and the background emails and reminders wait. Press **Turn read-only off** when you are done: your own settings keep working meanwhile. Each server follows the change within half a minute.',
      ],
    },
    {
      heading: 'Change a limit',
      paragraphs: [
        'Under **Limits**, each limit shows the value in effect, its default and the lowest and highest value allowed: the largest file and video, the devices with the writing reminder, the writers in a group or a shared diary, and the shared diary invites and message requests a writer may send in an hour.',
      ],
      steps: [
        'Type the new value and press **Save**, or press **Reset to default**.',
        'A limit applies to new actions only: lowering one never deletes or hides what writers already have.',
      ],
    },
  ],
  limits: [
    'Every change on **App settings** is logged with the admin who made it and the optional note, which only admins read.',
    'A suspension and a ban cannot be chosen together.',
    'The moderation page stays available while sharing is paused.',
    'A model a writer chose for a task in their **AI Configuration** comes before the admin’s choice for it.',
    'Turning AI off for a writer leaves their account, their journal and their sharing as they are.',
  ],
};

export default article;
