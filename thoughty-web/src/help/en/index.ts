import type { HelpContent } from '../types.ts';
import accessTokens from './articles/access-tokens.ts';
import accountActivity from './articles/account-activity.ts';
import activeSessions from './articles/active-sessions.ts';
import aiChat from './articles/ai-chat.ts';
import aiKeyAndModels from './articles/ai-key-and-models.ts';
import aiNotAvailable from './articles/ai-not-available.ts';
import aiOverview from './articles/ai-overview.ts';
import appealADecision from './articles/appeal-a-decision.ts';
import attachments from './articles/attachments.ts';
import autoTag from './articles/auto-tag.ts';
import bookPreview from './articles/book-preview.ts';
import bookSources from './articles/book-sources.ts';
import bookVersions from './articles/book-versions.ts';
import calendarView from './articles/calendar-view.ts';
import cantSignIn from './articles/cant-sign-in.ts';
import changePassword from './articles/change-password.ts';
import cloudSync from './articles/cloud-sync.ts';
import comfortReads from './articles/comfort-reads.ts';
import commentControls from './articles/comment-controls.ts';
import composer from './articles/composer.ts';
import contactSupport from './articles/contact-support.ts';
import createAccount from './articles/create-account.ts';
import deleteAccount from './articles/delete-account.ts';
import deleteMessages from './articles/delete-messages.ts';
import diaries from './articles/diaries.ts';
import diaryAiChoice from './articles/diary-ai-choice.ts';
import dictation from './articles/dictation.ts';
import downloadYourData from './articles/download-your-data.ts';
import editingAndHistory from './articles/editing-and-history.ts';
import emailChoices from './articles/email-choices.ts';
import emailNotArriving from './articles/email-not-arriving.ts';
import entriesAboutSomeone from './articles/entries-about-someone.ts';
import entrySummary from './articles/entry-summary.ts';
import entryVisibility from './articles/entry-visibility.ts';
import errorMessages from './articles/error-messages.ts';
import exportEntries from './articles/export-entries.ts';
import featureTurnedOff from './articles/feature-turned-off.ts';
import readOnlyMaintenance from './articles/read-only-maintenance.ts';
import filters from './articles/filters.ts';
import firstEntry from './articles/first-entry.ts';
import focusMode from './articles/focus-mode.ts';
import followWriters from './articles/follow-writers.ts';
import followersByApproval from './articles/followers-by-approval.ts';
import forAdmins from './articles/for-admins.ts';
import getInspired from './articles/get-inspired.ts';
import groupConversations from './articles/group-conversations.ts';
import highlights from './articles/highlights.ts';
import importCalendar from './articles/import-calendar.ts';
import importDailyNotes from './articles/import-daily-notes.ts';
import importDayOne from './articles/import-day-one.ts';
import importFiles from './articles/import-files.ts';
import importGoogleKeep from './articles/import-google-keep.ts';
import importProblems from './articles/import-problems.ts';
import installThoughty from './articles/install-thoughty.ts';
import languageAndTheme from './articles/language-and-theme.ts';
import timeAndCalendar from './articles/time-and-calendar.ts';
import leaderboard from './articles/leaderboard.ts';
import lifeEras from './articles/life-eras.ts';
import lifeTracking from './articles/life-tracking.ts';
import lifeLogs from './articles/life-logs.ts';
import lifeGoals from './articles/life-goals.ts';
import lifeDashboards from './articles/life-dashboards.ts';
import lifeTimeline from './articles/life-timeline.ts';
import likesAndComments from './articles/likes-and-comments.ts';
import liveUpdates from './articles/live-updates.ts';
import localModelProblems from './articles/local-model-problems.ts';
import makeABook from './articles/make-a-book.ts';
import markdown from './articles/markdown.ts';
import meaningSearch from './articles/meaning-search.ts';
import memoirAnswers from './articles/memoir-answers.ts';
import memoir from './articles/memoir.ts';
import messageRequests from './articles/message-requests.ts';
import messagesNotifications from './articles/messages-notifications.ts';
import messages from './articles/messages.ts';
import moderationDecisions from './articles/moderation-decisions.ts';
import monthlyRecapEmail from './articles/monthly-recap-email.ts';
import moods from './articles/moods.ts';
import moveToDiary from './articles/move-to-diary.ts';
import alsoInOtherDiaries from './articles/also-in-other-diaries.ts';
import muteAndBlock from './articles/mute-and-block.ts';
import offline from './articles/offline.ts';
import onThisDay from './articles/on-this-day.ts';
import ownModel from './articles/own-model.ts';
import pinLock from './articles/pin-lock.ts';
import printEntries from './articles/print-entries.ts';
import privacyBlur from './articles/privacy-blur.ts';
import privateShareLinks from './articles/private-share-links.ts';
import quietMode from './articles/quiet-mode.ts';
import readLikeABook from './articles/read-like-a-book.ts';
import readingNotes from './articles/reading-notes.ts';
import recordsAndHabits from './articles/records-and-habits.ts';
import recycleBin from './articles/recycle-bin.ts';
import rephrase from './articles/rephrase.ts';
import reportAnEntry from './articles/report-an-entry.ts';
import rereadReminders from './articles/reread-reminders.ts';
import savedEntries from './articles/saved-entries.ts';
import savedSearches from './articles/saved-searches.ts';
import searchEntries from './articles/search-entries.ts';
import shareAsImage from './articles/share-as-image.ts';
import shareInAMessage from './articles/share-in-a-message.ts';
import sharedDiaries from './articles/shared-diaries.ts';
import shareWithSelectedPeople from './articles/share-with-selected-people.ts';
import sharingPaused from './articles/sharing-paused.ts';
import signIn from './articles/sign-in.ts';
import simpleMemoir from './articles/simple-memoir.ts';
import statsOverview from './articles/stats-overview.ts';
import tags from './articles/tags.ts';
import theBell from './articles/the-bell.ts';
import theFeed from './articles/the-feed.ts';
import theMenu from './articles/the-menu.ts';
import timeCapsules from './articles/time-capsules.ts';
import twoFactor from './articles/two-factor.ts';
import unsubscribe from './articles/unsubscribe.ts';
import verifyEmail from './articles/verify-email.ts';
import whatIsEncrypted from './articles/what-is-encrypted.ts';
import writingGoals from './articles/writing-goals.ts';
import writingReminderEmail from './articles/writing-reminder-email.ts';
import yearInReview from './articles/year-in-review.ts';
import templates from './articles/templates.ts';
import quickCapture from './articles/quick-capture.ts';
import entryActions from './articles/entry-actions.ts';
import selectEntries from './articles/select-entries.ts';
import linkEntries from './articles/link-entries.ts';
import openTasks from './articles/open-tasks.ts';
import places from './articles/places.ts';
import aiReadings from './articles/ai-readings.ts';
import findDuplicates from './articles/find-duplicates.ts';
import yourProfile from './articles/your-profile.ts';
import readingComfort from './articles/reading-comfort.ts';
import categories from './categories.ts';

/** The help centre in English: its topics, and its articles in the order each topic lists them. */
const content: HelpContent = {
  categories,
  articles: [
    createAccount,
    theMenu,
    firstEntry,
    composer,
    templates,
    quickCapture,
    markdown,
    openTasks,
    attachments,
    places,
    dictation,
    focusMode,
    linkEntries,
    entryActions,
    selectEntries,
    editingAndHistory,
    recycleBin,
    diaries,
    sharedDiaries,
    tags,
    moveToDiary,
    alsoInOtherDiaries,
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
    lifeTracking,
    lifeLogs,
    lifeGoals,
    lifeDashboards,
    lifeTimeline,
    quietMode,
    aiOverview,
    autoTag,
    rephrase,
    getInspired,
    entrySummary,
    aiChat,
    aiReadings,
    findDuplicates,
    diaryAiChoice,
    ownModel,
    aiKeyAndModels,
    makeABook,
    bookSources,
    bookPreview,
    bookVersions,
    printEntries,
    memoir,
    memoirAnswers,
    simpleMemoir,
    exportEntries,
    importFiles,
    importDayOne,
    importDailyNotes,
    importGoogleKeep,
    importCalendar,
    readingNotes,
    cloudSync,
    downloadYourData,
    entryVisibility,
    shareWithSelectedPeople,
    theFeed,
    followWriters,
    followersByApproval,
    likesAndComments,
    commentControls,
    savedEntries,
    muteAndBlock,
    privateShareLinks,
    shareAsImage,
    leaderboard,
    messages,
    groupConversations,
    messageRequests,
    shareInAMessage,
    deleteMessages,
    messagesNotifications,
    yourProfile,
    signIn,
    verifyEmail,
    changePassword,
    twoFactor,
    activeSessions,
    accountActivity,
    pinLock,
    privacyBlur,
    languageAndTheme,
    timeAndCalendar,
    readingComfort,
    accessTokens,
    deleteAccount,
    whatIsEncrypted,
    theBell,
    emailChoices,
    writingReminderEmail,
    monthlyRecapEmail,
    unsubscribe,
    installThoughty,
    reportAnEntry,
    moderationDecisions,
    appealADecision,
    forAdmins,
    cantSignIn,
    emailNotArriving,
    offline,
    aiNotAvailable,
    importProblems,
    sharingPaused,
    localModelProblems,
    liveUpdates,
    featureTurnedOff,
    readOnlyMaintenance,
    errorMessages,
    contactSupport,
  ],
};

export default content;
