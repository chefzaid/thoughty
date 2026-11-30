import type { HelpContent } from '../types.ts';
import attachments from './articles/attachments.ts';
import composer from './articles/composer.ts';
import createAccount from './articles/create-account.ts';
import diaries from './articles/diaries.ts';
import dictation from './articles/dictation.ts';
import editingAndHistory from './articles/editing-and-history.ts';
import firstEntry from './articles/first-entry.ts';
import focusMode from './articles/focus-mode.ts';
import markdown from './articles/markdown.ts';
import moveToDiary from './articles/move-to-diary.ts';
import recycleBin from './articles/recycle-bin.ts';
import tags from './articles/tags.ts';
import theMenu from './articles/the-menu.ts';
import categories from './categories.ts';

/** The help centre in English: its topics, and its articles in the order each topic lists them. */
const content: HelpContent = {
  categories,
  articles: [
    createAccount,
    theMenu,
    firstEntry,
    composer,
    markdown,
    attachments,
    dictation,
    focusMode,
    editingAndHistory,
    recycleBin,
    diaries,
    tags,
    moveToDiary,
  ],
};

export default content;
