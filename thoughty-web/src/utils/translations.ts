import { apiErrorsTranslations, type ApiErrorTranslationKey } from "./translations.apiErrors";
import { importApiErrorsTranslations } from "./translations.apiErrors.import";
import { appImportTranslations, type AppImportTranslationKey } from "./translations.appImport";
import { memoirTranslations, type MemoirTranslationKey } from "./translations.memoir";
import { memoirSimpleTranslations, type MemoirSimpleTranslationKey } from "./translations.memoirSimple";
import { memoirPhotosTranslations, type MemoirPhotosTranslationKey } from "./translations.memoirPhotos";
import { memoirFollowUpsTranslations, type MemoirFollowUpsTranslationKey } from "./translations.memoirFollowUps";
import { welcomeTranslations, type WelcomeTranslationKey } from "./translations.welcome";
import { publicLibraryTranslations, type PublicLibraryTranslationKey } from "./translations.publicLibrary";
import { reviewTranslations, type ReviewTranslationKey } from "./translations.review";
import { recycleBinTranslations, type RecycleBinTranslationKey } from "./translations.recycleBin";
import { searchTranslations, type SearchTranslationKey } from "./translations.search";
import { entryTitleTimeTranslations, type EntryTitleTimeTranslationKey } from "./translations.entryTitleTime";
import { moodTranslations, type MoodTranslationKey } from "./translations.mood";
import { writingTimesTranslations, type WritingTimesTranslationKey } from "./translations.writingTimes";
import { recordsTranslations, type RecordsTranslationKey } from "./translations.records";
import { topWordsTranslations, type TopWordsTranslationKey } from "./translations.topWords";
import { weeklyReflectionTranslations, type WeeklyReflectionTranslationKey } from "./translations.weeklyReflection";
import { taskListTranslations, type TaskListTranslationKey } from "./translations.taskList";
import { openTasksTranslations, type OpenTasksTranslationKey } from "./translations.openTasks";
import { promptCardsTranslations, type PromptCardsTranslationKey } from "./translations.promptCards";
import { inlineImagesTranslations, type InlineImagesTranslationKey } from "./translations.inlineImages";
import { videoAttachmentsTranslations, type VideoAttachmentsTranslationKey } from "./translations.videoAttachments";
import { printTranslations, type PrintTranslationKey } from "./translations.print";
import { rereadReminderTranslations, type RereadReminderTranslationKey } from "./translations.rereadReminder";
import { moveToDiaryTranslations, type MoveToDiaryTranslationKey } from "./translations.moveToDiary";
import { personDatesTranslations, type PersonDatesTranslationKey } from "./translations.personDates";
import { personReachOutTranslations, type PersonReachOutTranslationKey } from "./translations.personReachOut";
import { personNotesTranslations, type PersonNotesTranslationKey } from "./translations.personNotes";
import { personGroupsTranslations, type PersonGroupsTranslationKey } from "./translations.personGroups";
import { personMentionsTranslations, type PersonMentionsTranslationKey } from "./translations.personMentions";
import { focusModeTranslations, type FocusModeTranslationKey } from "./translations.focusMode";
import { composerDraftTranslations, type ComposerDraftTranslationKey } from "./translations.composerDraft";
import { signUpTranslations, type SignUpTranslationKey } from "./translations.signUp";
import { addEmailTranslations, type AddEmailTranslationKey } from "./translations.addEmail";
import { visitorPreferencesTranslations, type VisitorPreferencesTranslationKey } from "./translations.visitorPreferences";
import { passwordResetTranslations, type PasswordResetTranslationKey } from "./translations.passwordReset";
import { dictationTranslations, type DictationTranslationKey } from "./translations.dictation";
import { readerTranslations, type ReaderTranslationKey } from "./translations.reader";
import { entryChatTranslations, type EntryChatTranslationKey } from "./translations.entryChat";
import { privacyBlurTranslations, type PrivacyBlurTranslationKey } from "./translations.privacyBlur";
import { contentLockTranslations, type ContentLockTranslationKey } from "./translations.contentLock";
import { journalFeedTranslations, type JournalFeedTranslationKey } from "./translations.journalFeed";
import { savedEntriesTranslations, type SavedEntriesTranslationKey } from "./translations.savedEntries";
import { writerControlsTranslations, type WriterControlsTranslationKey } from "./translations.writerControls";
import { sharedAiChatTranslations, type SharedAiChatTranslationKey } from "./translations.sharedAiChat";
import { followApprovalTranslations, type FollowApprovalTranslationKey } from "./translations.followApproval";
import { feedParticipationTranslations, type FeedParticipationTranslationKey } from "./translations.feedParticipation";
import { accountActivityTranslations, type AccountActivityTranslationKey } from "./translations.accountActivity";
import { accessTokensTranslations, type AccessTokensTranslationKey } from "./translations.accessTokens";
import { feedTopicsTranslations, type FeedTopicsTranslationKey } from "./translations.feedTopics";
import { notificationsTranslations, type NotificationsTranslationKey } from "./translations.notifications";
import { calendarEventsTranslations, type CalendarEventsTranslationKey } from "./translations.calendarEvents";
import { messagesTranslations, type MessagesTranslationKey } from "./translations.messages";
import { messageSharingTranslations, type MessageSharingTranslationKey } from "./translations.messageSharing";
import { messageDeletionTranslations, type MessageDeletionTranslationKey } from "./translations.messageDeletion";
import { groupConversationTranslations, type GroupConversationTranslationKey } from "./translations.groupConversations";
import { sharedDiariesTranslations, type SharedDiariesTranslationKey } from "./translations.sharedDiaries";
import { messageRequestsTranslations, type MessageRequestsTranslationKey } from "./translations.messageRequests";
import { commentControlsTranslations, type CommentControlsTranslationKey } from "./translations.commentControls";
import { peopleCheckTranslations, type PeopleCheckTranslationKey } from "./translations.peopleCheck";
import { navigationTranslations, type NavigationTranslationKey } from "./translations.navigation";
import { helpTranslations, type HelpTranslationKey } from "./translations.help";
import { quickCaptureTranslations, type QuickCaptureTranslationKey } from "./translations.quickCapture";
import { quietModeTranslations, type QuietModeTranslationKey } from "./translations.quietMode";
import { featureFlagsTranslations, type FeatureFlagsTranslationKey } from "./translations.featureFlags";
import { entryTemplatesTranslations, type EntryTemplatesTranslationKey } from "./translations.entryTemplates";
import { diaryAiTranslations, type DiaryAiTranslationKey } from "./translations.diaryAi";
import { localModelTranslations, type LocalModelTranslationKey } from "./translations.localModel";
import { deviceSpeechTranslations, type DeviceSpeechTranslationKey } from "./translations.deviceSpeech";
import { builtInTemplatesTranslations, type BuiltInTemplatesTranslationKey } from "./translations.builtInTemplates";
import { markdownToolbarTranslations, type MarkdownToolbarTranslationKey } from "./translations.markdownToolbar";
import { landingTranslations, type LandingTranslationKey } from "./translations.landing";
import { aiChatTranslations, type AiChatTranslationKey } from "./translations.aiChat";
import { entryActionsTranslations, type EntryActionsTranslationKey } from "./translations.entryActions";
import { socialTranslations, type SocialTranslationKey } from "./translations.social";
import { audiencesTranslations, type AudiencesTranslationKey } from "./translations.audiences";
import { moderationTranslations, type ModerationTranslationKey } from "./translations.moderation";
import { adminTranslations, type AdminTranslationKey } from "./translations.admin";
import { appSettingsTranslations, type AppSettingsTranslationKey } from "./translations.appSettings";
import { publicPagesTranslations, type PublicPagesTranslationKey } from "./translations.publicPages";
import { searchFiltersTranslations, type SearchFiltersTranslationKey } from "./translations.searchFilters";
import { savedSearchesTranslations, type SavedSearchesTranslationKey } from "./translations.savedSearches";
import { lifeErasTranslations, type LifeErasTranslationKey } from "./translations.lifeEras";
import { onThisDayEmailTranslations, type OnThisDayEmailTranslationKey } from "./translations.onThisDayEmail";
import { monthlyRecapEmailTranslations, type MonthlyRecapEmailTranslationKey } from "./translations.monthlyRecapEmail";
import { writingReminderEmailTranslations, type WritingReminderEmailTranslationKey } from "./translations.writingReminderEmail";
import { writingReminderPushTranslations, type WritingReminderPushTranslationKey } from "./translations.writingReminderPush";
import { yearReviewEmailTranslations, type YearReviewEmailTranslationKey } from "./translations.yearReviewEmail";
import { optInEmailTranslations, type OptInEmailTranslationKey } from "./translations.optInEmail";
import { timeCapsuleTranslations, type TimeCapsuleTranslationKey } from "./translations.timeCapsule";
import { shareLinksTranslations, type ShareLinksTranslationKey } from "./translations.shareLinks";
import { peopleTranslations, type PeopleTranslationKey } from "./translations.people";
import { calendarTranslations, type CalendarTranslationKey } from "./translations.calendar";
import { tagsTranslations, type TagsTranslationKey } from "./translations.tags";
import { securityTranslations, type SecurityTranslationKey } from "./translations.security";
import { settingsTranslations, type SettingsTranslationKey } from "./translations.settings";
import { statsTranslations, type StatsTranslationKey } from "./translations.stats";
import { importExportTranslations, type ImportExportTranslationKey } from "./translations.importExport";
import { bookTranslations, type BookTranslationKey } from "./translations.book";
import { bookSourcesTranslations, type BookSourcesTranslationKey } from "./translations.bookSources";
import { bookPreviewTranslations, type BookPreviewTranslationKey } from "./translations.bookPreview";
import { authTranslations, type AuthTranslationKey } from "./translations.auth";
import { aiWritingTranslations, type AiWritingTranslationKey } from "./translations.aiWriting";
import { aiSettingsTranslations, type AiSettingsTranslationKey } from "./translations.aiSettings";
import { diariesTranslations, type DiariesTranslationKey } from "./translations.diaries";
import { entryDiariesTranslations, type EntryDiariesTranslationKey } from "./translations.entryDiaries";
import { writingGoalsTranslations, type WritingGoalsTranslationKey } from "./translations.writingGoals";
import { writingStreakTranslations, type WritingStreakTranslationKey } from "./translations.writingStreak";
import { comfortReadsTranslations, type ComfortReadsTranslationKey } from "./translations.comfortReads";
import { entryLocationTranslations, type EntryLocationTranslationKey } from "./translations.entryLocation";
import { readingNotesTranslations, type ReadingNotesTranslationKey } from "./translations.readingNotes";
import { supportResourcesTranslations, type SupportResourcesTranslationKey } from "./translations.supportResources";
import { shareImageTranslations, type ShareImageTranslationKey } from "./translations.shareImage";
import { subscriptionTranslations, type SubscriptionTranslationKey } from "./translations.subscription";
import { cloudSyncTranslations, type CloudSyncTranslationKey } from "./translations.cloudSync";
import { journalTranslations, type JournalTranslationKey } from "./translations.journal";
import { commonTranslations, type CommonTranslationKey } from "./translations.common";
import { fillTranslationParams } from "./translationParams";
import { currentAppLimits } from "./appLimits";

/** Every key, merged from the feature files beside this one (translations.<feature>.ts). */
export type TranslationKey =
  | AddEmailTranslationKey
  | VisitorPreferencesTranslationKey
  | ApiErrorTranslationKey
  | AppImportTranslationKey
  | ReadingNotesTranslationKey
  | MemoirTranslationKey
  | MemoirSimpleTranslationKey
  | MemoirPhotosTranslationKey
  | MemoirFollowUpsTranslationKey
  | WelcomeTranslationKey
  | PublicLibraryTranslationKey
  | ReviewTranslationKey
  | RecycleBinTranslationKey
  | SearchTranslationKey
  | EntryTitleTimeTranslationKey
  | MoodTranslationKey
  | WritingTimesTranslationKey
  | RecordsTranslationKey
  | TopWordsTranslationKey
  | WeeklyReflectionTranslationKey
  | TaskListTranslationKey
  | OpenTasksTranslationKey
  | PromptCardsTranslationKey
  | InlineImagesTranslationKey
  | VideoAttachmentsTranslationKey
  | PrintTranslationKey
  | RereadReminderTranslationKey
  | MoveToDiaryTranslationKey
  | PersonDatesTranslationKey
  | PersonReachOutTranslationKey
  | PersonNotesTranslationKey
  | PersonGroupsTranslationKey
  | PersonMentionsTranslationKey
  | FocusModeTranslationKey
  | ComposerDraftTranslationKey
  | SignUpTranslationKey
  | PasswordResetTranslationKey
  | DictationTranslationKey
  | ReaderTranslationKey
  | EntryChatTranslationKey
  | PrivacyBlurTranslationKey
  | ContentLockTranslationKey
  | JournalFeedTranslationKey
  | SavedEntriesTranslationKey
  | WriterControlsTranslationKey
  | SharedAiChatTranslationKey
  | FollowApprovalTranslationKey
  | FeedParticipationTranslationKey
  | AccountActivityTranslationKey
  | AccessTokensTranslationKey
  | CommentControlsTranslationKey
  | PeopleCheckTranslationKey
  | FeedTopicsTranslationKey
  | NotificationsTranslationKey
  | CalendarEventsTranslationKey
  | MessagesTranslationKey
  | MessageSharingTranslationKey
  | MessageDeletionTranslationKey
  | GroupConversationTranslationKey
  | SharedDiariesTranslationKey
  | EntryDiariesTranslationKey
  | MessageRequestsTranslationKey
  | NavigationTranslationKey
  | HelpTranslationKey
  | QuickCaptureTranslationKey
  | QuietModeTranslationKey
  | FeatureFlagsTranslationKey
  | EntryTemplatesTranslationKey
  | DiaryAiTranslationKey
  | LocalModelTranslationKey
  | DeviceSpeechTranslationKey
  | BuiltInTemplatesTranslationKey
  | MarkdownToolbarTranslationKey
  | LandingTranslationKey
  | AiChatTranslationKey
  | EntryActionsTranslationKey
  | SocialTranslationKey
  | AudiencesTranslationKey
  | ModerationTranslationKey
  | AdminTranslationKey
  | AppSettingsTranslationKey
  | PublicPagesTranslationKey
  | SearchFiltersTranslationKey
  | SavedSearchesTranslationKey
  | LifeErasTranslationKey
  | OnThisDayEmailTranslationKey
  | MonthlyRecapEmailTranslationKey
  | WritingReminderEmailTranslationKey
  | WritingReminderPushTranslationKey
  | YearReviewEmailTranslationKey
  | OptInEmailTranslationKey
  | TimeCapsuleTranslationKey
  | ShareLinksTranslationKey
  | PeopleTranslationKey
  | CalendarTranslationKey
  | TagsTranslationKey
  | SecurityTranslationKey
  | SettingsTranslationKey
  | StatsTranslationKey
  | ImportExportTranslationKey
  | BookTranslationKey
  | BookSourcesTranslationKey
  | BookPreviewTranslationKey
  | AuthTranslationKey
  | AiWritingTranslationKey
  | AiSettingsTranslationKey
  | DiariesTranslationKey
  | WritingGoalsTranslationKey
  | WritingStreakTranslationKey
  | ComfortReadsTranslationKey
  | EntryLocationTranslationKey
  | SupportResourcesTranslationKey
  | ShareImageTranslationKey
  | SubscriptionTranslationKey
  | CloudSyncTranslationKey
  | JournalTranslationKey
  | CommonTranslationKey;

export type Language = "en" | "fr";

export type TranslationParams = Record<string, string | number>;

export type Translations = Record<Language, Record<TranslationKey, string>>;

export const translations: Translations = {
  en: {
    ...apiErrorsTranslations.en,
    ...importApiErrorsTranslations.en,
    ...appImportTranslations.en,
    ...readingNotesTranslations.en,
    ...memoirTranslations.en,
    ...memoirSimpleTranslations.en,
    ...memoirPhotosTranslations.en,
    ...memoirFollowUpsTranslations.en,
    ...welcomeTranslations.en,
    ...publicLibraryTranslations.en,
    ...reviewTranslations.en,
    ...recycleBinTranslations.en,
    ...searchTranslations.en,
    ...entryTitleTimeTranslations.en,
    ...moodTranslations.en,
    ...writingTimesTranslations.en,
    ...recordsTranslations.en,
    ...topWordsTranslations.en,
    ...weeklyReflectionTranslations.en,
    ...taskListTranslations.en,
    ...openTasksTranslations.en,
    ...promptCardsTranslations.en,
    ...inlineImagesTranslations.en,
    ...videoAttachmentsTranslations.en,
    ...printTranslations.en,
    ...rereadReminderTranslations.en,
    ...moveToDiaryTranslations.en,
    ...personDatesTranslations.en,
    ...personReachOutTranslations.en,
    ...personNotesTranslations.en,
    ...personGroupsTranslations.en,
    ...personMentionsTranslations.en,
    ...focusModeTranslations.en,
    ...composerDraftTranslations.en,
    ...signUpTranslations.en,
    ...addEmailTranslations.en,
    ...visitorPreferencesTranslations.en,
    ...passwordResetTranslations.en,
    ...dictationTranslations.en,
    ...readerTranslations.en,
    ...entryChatTranslations.en,
    ...privacyBlurTranslations.en,
    ...contentLockTranslations.en,
    ...journalFeedTranslations.en,
    ...savedEntriesTranslations.en,
    ...writerControlsTranslations.en,
    ...sharedAiChatTranslations.en,
    ...followApprovalTranslations.en,
    ...feedParticipationTranslations.en,
    ...accountActivityTranslations.en,
    ...accessTokensTranslations.en,
    ...feedTopicsTranslations.en,
    ...notificationsTranslations.en,
    ...calendarEventsTranslations.en,
    ...messagesTranslations.en,
    ...messageSharingTranslations.en,
    ...messageDeletionTranslations.en,
    ...groupConversationTranslations.en,
    ...sharedDiariesTranslations.en,
    ...messageRequestsTranslations.en,
    ...commentControlsTranslations.en,
    ...peopleCheckTranslations.en,
    ...navigationTranslations.en,
    ...helpTranslations.en,
    ...quickCaptureTranslations.en,
    ...quietModeTranslations.en,
    ...featureFlagsTranslations.en,
    ...entryTemplatesTranslations.en,
    ...diaryAiTranslations.en,
    ...localModelTranslations.en,
    ...deviceSpeechTranslations.en,
    ...builtInTemplatesTranslations.en,
    ...markdownToolbarTranslations.en,
    ...landingTranslations.en,
    ...aiChatTranslations.en,
    ...entryActionsTranslations.en,
    ...socialTranslations.en,
    ...audiencesTranslations.en,
    ...moderationTranslations.en,
    ...adminTranslations.en,
    ...appSettingsTranslations.en,
    ...publicPagesTranslations.en,
    ...searchFiltersTranslations.en,
    ...savedSearchesTranslations.en,
    ...lifeErasTranslations.en,
    ...onThisDayEmailTranslations.en,
    ...monthlyRecapEmailTranslations.en,
    ...writingReminderEmailTranslations.en,
    ...writingReminderPushTranslations.en,
    ...yearReviewEmailTranslations.en,
    ...optInEmailTranslations.en,
    ...timeCapsuleTranslations.en,
    ...shareLinksTranslations.en,
    ...peopleTranslations.en,
    ...calendarTranslations.en,
    ...tagsTranslations.en,
    ...securityTranslations.en,
    ...settingsTranslations.en,
    ...statsTranslations.en,
    ...importExportTranslations.en,
    ...bookTranslations.en,
    ...bookSourcesTranslations.en,
    ...bookPreviewTranslations.en,
    ...authTranslations.en,
    ...aiWritingTranslations.en,
    ...aiSettingsTranslations.en,
    ...diariesTranslations.en,
    ...entryDiariesTranslations.en,
    ...writingGoalsTranslations.en,
    ...writingStreakTranslations.en,
    ...comfortReadsTranslations.en,
    ...entryLocationTranslations.en,
    ...supportResourcesTranslations.en,
    ...shareImageTranslations.en,
    ...subscriptionTranslations.en,
    ...cloudSyncTranslations.en,
    ...journalTranslations.en,
    ...commonTranslations.en,
  },
  fr: {
    ...apiErrorsTranslations.fr,
    ...importApiErrorsTranslations.fr,
    ...appImportTranslations.fr,
    ...readingNotesTranslations.fr,
    ...memoirTranslations.fr,
    ...memoirSimpleTranslations.fr,
    ...memoirPhotosTranslations.fr,
    ...memoirFollowUpsTranslations.fr,
    ...welcomeTranslations.fr,
    ...publicLibraryTranslations.fr,
    ...reviewTranslations.fr,
    ...recycleBinTranslations.fr,
    ...searchTranslations.fr,
    ...entryTitleTimeTranslations.fr,
    ...moodTranslations.fr,
    ...writingTimesTranslations.fr,
    ...recordsTranslations.fr,
    ...topWordsTranslations.fr,
    ...weeklyReflectionTranslations.fr,
    ...taskListTranslations.fr,
    ...openTasksTranslations.fr,
    ...promptCardsTranslations.fr,
    ...inlineImagesTranslations.fr,
    ...videoAttachmentsTranslations.fr,
    ...printTranslations.fr,
    ...rereadReminderTranslations.fr,
    ...moveToDiaryTranslations.fr,
    ...personDatesTranslations.fr,
    ...personReachOutTranslations.fr,
    ...personNotesTranslations.fr,
    ...personGroupsTranslations.fr,
    ...personMentionsTranslations.fr,
    ...focusModeTranslations.fr,
    ...composerDraftTranslations.fr,
    ...signUpTranslations.fr,
    ...addEmailTranslations.fr,
    ...visitorPreferencesTranslations.fr,
    ...passwordResetTranslations.fr,
    ...dictationTranslations.fr,
    ...readerTranslations.fr,
    ...entryChatTranslations.fr,
    ...privacyBlurTranslations.fr,
    ...contentLockTranslations.fr,
    ...journalFeedTranslations.fr,
    ...savedEntriesTranslations.fr,
    ...writerControlsTranslations.fr,
    ...sharedAiChatTranslations.fr,
    ...followApprovalTranslations.fr,
    ...feedParticipationTranslations.fr,
    ...accountActivityTranslations.fr,
    ...accessTokensTranslations.fr,
    ...feedTopicsTranslations.fr,
    ...notificationsTranslations.fr,
    ...calendarEventsTranslations.fr,
    ...messagesTranslations.fr,
    ...messageSharingTranslations.fr,
    ...messageDeletionTranslations.fr,
    ...groupConversationTranslations.fr,
    ...sharedDiariesTranslations.fr,
    ...messageRequestsTranslations.fr,
    ...commentControlsTranslations.fr,
    ...peopleCheckTranslations.fr,
    ...navigationTranslations.fr,
    ...helpTranslations.fr,
    ...quickCaptureTranslations.fr,
    ...quietModeTranslations.fr,
    ...featureFlagsTranslations.fr,
    ...entryTemplatesTranslations.fr,
    ...diaryAiTranslations.fr,
    ...localModelTranslations.fr,
    ...deviceSpeechTranslations.fr,
    ...builtInTemplatesTranslations.fr,
    ...markdownToolbarTranslations.fr,
    ...landingTranslations.fr,
    ...aiChatTranslations.fr,
    ...entryActionsTranslations.fr,
    ...socialTranslations.fr,
    ...audiencesTranslations.fr,
    ...moderationTranslations.fr,
    ...adminTranslations.fr,
    ...appSettingsTranslations.fr,
    ...publicPagesTranslations.fr,
    ...searchFiltersTranslations.fr,
    ...savedSearchesTranslations.fr,
    ...lifeErasTranslations.fr,
    ...onThisDayEmailTranslations.fr,
    ...monthlyRecapEmailTranslations.fr,
    ...writingReminderEmailTranslations.fr,
    ...writingReminderPushTranslations.fr,
    ...yearReviewEmailTranslations.fr,
    ...optInEmailTranslations.fr,
    ...timeCapsuleTranslations.fr,
    ...shareLinksTranslations.fr,
    ...peopleTranslations.fr,
    ...calendarTranslations.fr,
    ...tagsTranslations.fr,
    ...securityTranslations.fr,
    ...settingsTranslations.fr,
    ...statsTranslations.fr,
    ...importExportTranslations.fr,
    ...bookTranslations.fr,
    ...bookSourcesTranslations.fr,
    ...bookPreviewTranslations.fr,
    ...authTranslations.fr,
    ...aiWritingTranslations.fr,
    ...aiSettingsTranslations.fr,
    ...diariesTranslations.fr,
    ...entryDiariesTranslations.fr,
    ...writingGoalsTranslations.fr,
    ...writingStreakTranslations.fr,
    ...comfortReadsTranslations.fr,
    ...entryLocationTranslations.fr,
    ...supportResourcesTranslations.fr,
    ...shareImageTranslations.fr,
    ...subscriptionTranslations.fr,
    ...cloudSyncTranslations.fr,
    ...journalTranslations.fr,
    ...commonTranslations.fr,
  },
};

export const getTranslation = (lang: string, key: string, params: TranslationParams = {}): string => {
  const language = translations[lang as Language] || translations["en"];
  const text = language[key as TranslationKey] || key;
  // A key read from data can be missing at run time (a diary without a visibility); it comes back as it was. Every
  // text may name a limit in effect ({uploadFileMb}, {groupMembers}…), as the API last said it.
  return typeof text === "string" ? fillTranslationParams(text, { ...currentAppLimits(), ...params }) : text;
};

export type TranslationFunction = (key: string, params?: TranslationParams) => string;
