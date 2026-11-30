import type { HelpContent } from '../types.ts';
import attachments from './articles/attachments.ts';
import calendarView from './articles/calendar-view.ts';
import comfortReads from './articles/comfort-reads.ts';
import composer from './articles/composer.ts';
import createAccount from './articles/create-account.ts';
import diaries from './articles/diaries.ts';
import dictation from './articles/dictation.ts';
import editingAndHistory from './articles/editing-and-history.ts';
import entriesAboutSomeone from './articles/entries-about-someone.ts';
import filters from './articles/filters.ts';
import firstEntry from './articles/first-entry.ts';
import focusMode from './articles/focus-mode.ts';
import highlights from './articles/highlights.ts';
import lifeEras from './articles/life-eras.ts';
import markdown from './articles/markdown.ts';
import meaningSearch from './articles/meaning-search.ts';
import moods from './articles/moods.ts';
import moveToDiary from './articles/move-to-diary.ts';
import onThisDay from './articles/on-this-day.ts';
import quietMode from './articles/quiet-mode.ts';
import readLikeABook from './articles/read-like-a-book.ts';
import recordsAndHabits from './articles/records-and-habits.ts';
import recycleBin from './articles/recycle-bin.ts';
import rereadReminders from './articles/reread-reminders.ts';
import savedSearches from './articles/saved-searches.ts';
import searchEntries from './articles/search-entries.ts';
import statsOverview from './articles/stats-overview.ts';
import tags from './articles/tags.ts';
import theMenu from './articles/the-menu.ts';
import timeCapsules from './articles/time-capsules.ts';
import writingGoals from './articles/writing-goals.ts';
import yearInReview from './articles/year-in-review.ts';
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
    searchEntries,
    filters,
    savedSearches,
    calendarView,
    meaningSearch,
    entriesAboutSomeone,
    highlights,
    onThisDay,
    timeCapsules,
    rereadReminders,
    readLikeABook,
    comfortReads,
    lifeEras,
    statsOverview,
    writingGoals,
    moods,
    recordsAndHabits,
    yearInReview,
    quietMode,
  ],
};

export default content;
