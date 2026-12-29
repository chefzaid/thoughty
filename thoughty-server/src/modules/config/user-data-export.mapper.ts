import type {
  Attachment,
  CalendarEvent,
  ComposerDraft,
  Diary,
  Entry,
  EntryRevision,
  LifeEra,
  MonthlyRecapEmail,
  OnThisDayEmail,
  PersonalAccessToken,
  SavedSearch,
  Setting,
  ShareLink,
  TimeCapsule,
  User,
  WeeklyReflection,
  WritingReminderEmail,
  YearReviewEmail,
  YearReviewMood,
} from '@/database/entities';
import { entryLocationOf } from '@/common/utils/entry-location.util';
import { isPlaceholderEmail } from '@/common/utils/placeholder-email.util';
import { isExportableSettingKey } from './config.service';
import { type DownloadedAudiences, exportOptInEmail } from './user-data-export.helpers';

export interface UserDataDownloadInput {
  user: User | null;
  diaries: Diary[];
  entries: Entry[];
  revisions: EntryRevision[];
  attachments: Attachment[];
  settings: Setting[];
  social: Record<string, unknown>;
  memoir: unknown;
  yearReviewMoods: YearReviewMood[];
  savedSearches: SavedSearch[];
  lifeEras: LifeEra[];
  people: unknown;
  onThisDayEmail: OnThisDayEmail | null;
  monthlyRecapEmail: MonthlyRecapEmail | null;
  capsules: TimeCapsule[];
  shareLinks: ShareLink[];
  composerDraft: ComposerDraft | null;
  accountEvents: Array<{ kind: unknown; browser: unknown; system: unknown; createdAt: unknown }>;
  newBrowserEmail: boolean;
  weeklyReflections: WeeklyReflection[];
  accessTokens: PersonalAccessToken[];
  writingReminderEmail: WritingReminderEmail | null;
  calendarEvents: CalendarEvent[];
  yearReviewEmail: YearReviewEmail | null;
  audiences: DownloadedAudiences;
  aiAccess: unknown;
  pushDevices: unknown;
  aiChats: unknown;
  sharedDiaries: unknown;
  entryDiaries: unknown;
  life: Record<string, unknown>;
}

function mapSafeUser(user: User | null) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    // A placeholder stands for no address: the download says so rather than copy it
    email: isPlaceholderEmail(user.email) ? null : user.email,
    authProvider: user.authProvider,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    followersByApproval: user.followersByApproval,
    messageRequestsEnabled: user.messageRequestsEnabled,
    publicFeed: user.publicFeed,
    // Chosen in Profile (null follows the device), then the device's (ADR 0030)
    timeZone: user.timeZone,
    weekStart: user.weekStart,
    deviceTimeZone: user.deviceTimeZone,
    deviceWeekStart: user.deviceWeekStart,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/** Projects loaded account entities into the GDPR data-download payload. */
export function buildUserDataDownload(data: UserDataDownloadInput): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    user: mapSafeUser(data.user),
    diaries: data.diaries.map((diary) => ({
      id: diary.id,
      name: diary.name,
      icon: diary.icon,
      color: diary.color,
      visibility: diary.visibility,
      isDefault: diary.isDefault,
      position: diary.position,
      goalType: diary.goalType,
      goalTarget: diary.goalTarget,
      defaultTemplateId: diary.defaultTemplateId,
      isLocked: diary.isLocked,
      createdAt: diary.createdAt,
      writingReminder: diary.writingReminder
        ? {
            enabled: diary.writingReminder.enabled,
            deliveryHour: diary.writingReminder.deliveryHour,
            timeZone: diary.writingReminder.timeZone,
            nextSendAt: diary.writingReminder.nextSendAt,
            lastSentOn: diary.writingReminder.lastSentOn,
            createdAt: diary.writingReminder.createdAt,
            updatedAt: diary.writingReminder.updatedAt,
          }
        : null,
    })),
    entries: data.entries.map((entry) => ({
      id: entry.id,
      diaryId: entry.diaryId,
      date: entry.date,
      index: entry.index,
      timeOfDay: entry.timeOfDay,
      title: entry.title,
      mood: entry.mood,
      feelings: entry.feelings,
      location: entryLocationOf(entry),
      content: entry.content,
      tags: entry.tags,
      format: entry.format,
      visibility: entry.visibility,
      // Shared with selected people: the writers chosen one by one and the lists chosen (`readerLists`)
      audience: data.audiences.byEntry.get(entry.id) ?? null,
      commentPolicy: entry.commentPolicy,
      isFavorite: entry.isFavorite,
      createdAt: entry.createdAt,
      deletedAt: entry.deletedAt,
      sealedUntil: entry.sealedUntil,
      rereadOn: entry.rereadOn,
      importedAt: entry.importedAt,
      isLocked: entry.isLocked,
      // An entry a co-writer left behind in the writer's shared diary (ADR 0026)
      byFormerMember: entry.byFormerMember,
    })),
    // The diaries the writer shares or was invited to write in (ADR 0026)
    sharedDiaries: data.sharedDiaries,
    // The other diaries the writer's entries are shown in besides their home (ADR 0027)
    entryDiaries: data.entryDiaries,
    // The lists of approved followers the writer shares entries with
    readerLists: data.audiences.readerLists,
    revisions: data.revisions.map((revision) => ({
      id: revision.id,
      entryId: revision.entryId,
      title: revision.title,
      timeOfDay: revision.timeOfDay,
      mood: revision.mood,
      feelings: revision.feelings,
      content: revision.content,
      tags: revision.tags,
      date: revision.date,
      format: revision.format,
      visibility: revision.visibility,
      createdAt: revision.createdAt,
      // Who replaced this version: the writer, or another member of the shared diary (ADR 0026)
      editedBy: revision.editedBy,
    })),
    attachments: data.attachments.map((attachment) => ({
      id: attachment.id,
      entryId: attachment.entryId,
      originalFilename: attachment.originalFilename,
      mimetype: attachment.mimetype,
      size: attachment.size,
      hasPosterFrame: Boolean(attachment.posterFilename),
      transcript: attachment.transcript,
      transcribedAt: attachment.transcribedAt,
      createdAt: attachment.createdAt,
    })),
    settings: data.settings
      .filter((setting) => isExportableSettingKey(setting.key))
      .map((setting) => ({ key: setting.key, value: setting.value, updatedAt: setting.updatedAt })),
    aiAccess: data.aiAccess,
    // The writer's chats with the AI about their entries, one per entry; the copies they shared are in `sharedAiChats`
    aiChats: data.aiChats,
    ...data.social,
    memoir: data.memoir,
    yearReviewMoods: data.yearReviewMoods.map((mood) => ({
      year: mood.year,
      diaryId: mood.diaryId,
      months: mood.months,
      summary: mood.summary,
      analyzedEntries: mood.analyzedEntries,
      generatedAt: mood.createdAt,
    })),
    weeklyReflections: data.weeklyReflections.map((reflection) => ({
      diaryId: reflection.diaryId,
      weekStart: reflection.weekStart,
      weekEnd: reflection.weekEnd,
      themes: reflection.themes,
      summary: reflection.summary,
      question: reflection.question,
      analyzedEntries: reflection.analyzedEntries,
      generatedAt: reflection.createdAt,
    })),
    savedSearches: data.savedSearches.map((saved) => ({
      name: saved.name,
      diaryId: saved.diaryId,
      filters: saved.filters,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    })),
    // The ID is what a saved search's `eraId` filter refers to
    lifeEras: data.lifeEras.map((era) => ({
      id: era.id,
      name: era.name,
      startDate: era.startDate,
      endDate: era.endDate,
      color: era.color,
      emoji: era.emoji,
      note: era.note,
      // The Life tracking area, state and optional quality rating of a state span (ADR 0029 › Life timeline, events and state spans)
      areaId: era.areaId ?? null,
      state: era.state ?? null,
      rating: era.rating ?? null,
      createdAt: era.createdAt,
      updatedAt: era.updatedAt,
    })),
    // Life ERP (ADR 0029): areas, metrics, values and logs, scale presets, the check-in's reminder and reflections, goals, dashboards and life events
    ...data.life,
    people: data.people,
    onThisDayEmail: exportOptInEmail(data.onThisDayEmail),
    monthlyRecapEmail: exportOptInEmail(data.monthlyRecapEmail),
    writingReminderEmail: exportOptInEmail(data.writingReminderEmail),
    // The devices the writing reminder comes to: each one's push service, browser and system, never its address or keys
    writingReminderDevices: data.pushDevices,
    yearReviewEmail: exportOptInEmail(data.yearReviewEmail),
    // When each time capsule was sealed for and when it opened; a sealed one's text is with its entry
    timeCapsules: data.capsules.map((capsule) => ({
      entryId: capsule.entryId,
      opensOn: capsule.opensOn,
      openHour: capsule.openHour,
      timeZone: capsule.timeZone,
      openAt: capsule.openAt,
      openedAt: capsule.openedAt,
      sealedAt: capsule.createdAt,
    })),
    // Private share links, without their tokens: what each shares, until when, and how often it was read
    shareLinks: data.shareLinks.map((link) => ({
      entryId: link.entryId,
      bookVersionId: link.bookVersionId,
      label: link.label,
      showMood: link.showMood,
      showTags: link.showTags,
      maxViews: link.maxViews,
      viewCount: link.viewCount,
      lastViewedAt: link.lastViewedAt,
      expiresAt: link.expiresAt,
      createdAt: link.createdAt,
    })),
    // The new entry still being written in the composer, saved from any device; null when there is none
    composerDraft: data.composerDraft
      ? {
          title: data.composerDraft.title,
          content: data.composerDraft.content,
          tags: data.composerDraft.tags,
          format: data.composerDraft.format,
          mood: data.composerDraft.mood,
          feelings: data.composerDraft.feelings,
          revision: data.composerDraft.revision,
          createdAt: data.composerDraft.createdAt,
          updatedAt: data.composerDraft.updatedAt,
        }
      : null,
    // The past year's sign-ins and security changes, with browser and system names only
    accountActivity: {
      newBrowserEmail: data.newBrowserEmail,
      events: data.accountEvents.map(({ kind, browser, system, createdAt }) => ({ kind, browser, system, createdAt })),
    },
    // Personal access tokens for the public API: names, scopes and dates, never a token or its hash
    accessTokens: data.accessTokens.map(({ name, tokenHint, scopes, timeZone, expiresAt, lastUsedAt, createdAt }) => ({
      name, hint: tokenHint, scopes, timeZone, expiresAt, lastUsedAt, createdAt,
    })),
    // The events of the imported calendar files, a repeating one with how it repeats
    calendarEvents: data.calendarEvents.map(({ uid, summary, location, allDay, startsAt, endsAt, startDate, endDate, recurrence, createdAt, updatedAt }) => ({
      uid, summary, location, allDay, startsAt, endsAt, startDate, endDate, recurrence, importedAt: createdAt, updatedAt,
    })),
  };
}
