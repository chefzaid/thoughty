import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Attachment,
  CalendarEvent,
  CommentLike,
  ComposerDraft,
  Diary,
  Entry,
  EntryComment,
  EntryLike,
  EntryRevision,
  MemoirAnswer,
  MemoirPhotoAnswer,
  MemoirProgram,
  MemoirSnooze,
  OnThisDayEmail,
  MonthlyRecapEmail,
  WritingReminderEmail,
  YearReviewEmail,
  YearReviewMood,
  WeeklyReflection,
  PersonalAccessToken,
  SavedSearch,
  LifeEra,
  Person,
  Setting,
  ShareLink,
  TimeCapsule,
  User,
  SavedEntry,
  TopicFollow,
  UserBlock,
  UserFollow,
  UserMute,
} from '@/database/entities';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { collectPeopleForDownload } from '@/modules/people/people-download';
import { isExportableSettingKey } from './config.service';
import { ContentLockedException, holdsLockedContent, isContentUnlocked } from '@/common/content-lock';
import { apiError } from '@/common/errors';
import { isPlaceholderEmail } from '@/common/utils/placeholder-email.util';
import { entryLocationOf } from '@/common/utils/entry-location.util';
import { AccountActivityService } from '@/modules/auth/account-activity/account-activity.service';
import { collectAudiences, CONVERSATIONS_DOWNLOAD_SQL, type ConversationDownloadRow, exportConversations, exportOptInEmail } from './user-data-export.helpers';
import { collectModerationForDownload } from '@/modules/moderation/moderation-download';
import { collectSharedAiChatsForDownload } from '@/modules/shared-ai-chats/shared-ai-chats-download';
import { collectAiAccessForDownload } from '@/modules/admin/ai-access-download';
import { collectAiChatsForDownload } from '@/modules/ai/ai-chat-download';
import { collectPushDevicesForDownload } from '@/modules/push-notifications/push-download';
import { collectSharedDiariesForDownload } from '@/modules/shared-diaries/shared-diaries-download';
import { collectEntryDiariesForDownload } from '@/modules/entry-diaries/entry-diaries-download';
import { collectLifeCheckInReflectionsForDownload, collectLifeCheckInReminderForDownload, collectLifeErpForDownload, collectLifeScalesForDownload } from '@/modules/life/life-download';

@Injectable()
export class UserDataExportService {
  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(EntryRevision)
    private readonly revisionRepository: Repository<EntryRevision>,
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    @InjectRepository(UserFollow)
    private readonly followRepository: Repository<UserFollow>,
    @InjectRepository(EntryComment)
    private readonly commentRepository: Repository<EntryComment>,
    @InjectRepository(EntryLike)
    private readonly entryLikeRepository: Repository<EntryLike>,
    @InjectRepository(CommentLike)
    private readonly commentLikeRepository: Repository<CommentLike>,
    @InjectRepository(MemoirProgram)
    private readonly memoirProgramRepository: Repository<MemoirProgram>,
    @InjectRepository(MemoirAnswer)
    private readonly memoirAnswerRepository: Repository<MemoirAnswer>,
    @InjectRepository(YearReviewMood)
    private readonly yearReviewMoodRepository: Repository<YearReviewMood>,
    @InjectRepository(SavedSearch)
    private readonly savedSearchRepository: Repository<SavedSearch>,
    @InjectRepository(LifeEra)
    private readonly lifeEraRepository: Repository<LifeEra>,
    @InjectRepository(Person)
    private readonly personRepository: Repository<Person>,
    @InjectRepository(OnThisDayEmail)
    private readonly onThisDayEmailRepository: Repository<OnThisDayEmail>,
    @InjectRepository(MonthlyRecapEmail)
    private readonly monthlyRecapEmailRepository: Repository<MonthlyRecapEmail>,
    @InjectRepository(TimeCapsule)
    private readonly timeCapsuleRepository: Repository<TimeCapsule>,
    private readonly timeCapsules: TimeCapsuleService,
    @InjectRepository(ShareLink)
    private readonly shareLinkRepository: Repository<ShareLink>,
    @InjectRepository(MemoirSnooze)
    private readonly memoirSnoozeRepository: Repository<MemoirSnooze>,
    @InjectRepository(ComposerDraft)
    private readonly composerDraftRepository: Repository<ComposerDraft>,
    @InjectRepository(SavedEntry)
    private readonly savedEntryRepository: Repository<SavedEntry>,
    @InjectRepository(TopicFollow)
    private readonly topicFollowRepository: Repository<TopicFollow>,
    @InjectRepository(UserMute)
    private readonly muteRepository: Repository<UserMute>,
    @InjectRepository(UserBlock)
    private readonly blockRepository: Repository<UserBlock>,
    private readonly accountActivity: AccountActivityService,
    @InjectRepository(WeeklyReflection)
    private readonly weeklyReflectionRepository: Repository<WeeklyReflection>,
    @InjectRepository(PersonalAccessToken)
    private readonly accessTokenRepository: Repository<PersonalAccessToken>,
    @InjectRepository(WritingReminderEmail)
    private readonly writingReminderEmailRepository: Repository<WritingReminderEmail>,
    @InjectRepository(MemoirPhotoAnswer)
    private readonly memoirPhotoAnswerRepository: Repository<MemoirPhotoAnswer>,
    @InjectRepository(CalendarEvent)
    private readonly calendarEventRepository: Repository<CalendarEvent>,
    @InjectRepository(YearReviewEmail)
    private readonly yearReviewEmailRepository: Repository<YearReviewEmail>,
  ) {}

  /**
   * Everything the writer's account holds, locked diaries and entries included (it is their data), so
   * while anything is locked the request must be unlocked with the PIN (423 otherwise).
   */
  async downloadData(userId: number): Promise<Record<string, unknown>> {
    if (!isContentUnlocked(userId) && (await holdsLockedContent(this.entryRepository, userId))) {
      throw apiError(ContentLockedException, 'CONTENT_LOCKED');
    }
    const [user, diaries, entries, revisions, attachments, settings, social, memoir, yearReviewMoods, savedSearches, lifeEras, people, onThisDayEmail, monthlyRecapEmail, capsules, shareLinks, composerDraft, accountEvents, newBrowserEmail, weeklyReflections, accessTokens, writingReminderEmail, calendarEvents, yearReviewEmail, audiences, aiAccess, pushDevices, aiChats, sharedDiaries, entryDiaries, lifeErp, lifeErpScales, lifeCheckInReminder, lifeCheckInReflections] = await Promise.all([
      this.userRepository.findOne({ where: { id: userId } }),
      // With each diary's own writing reminder hour, when it has one
      this.diaryRepository.find({ where: { userId }, order: { position: 'ASC' }, relations: { writingReminder: true } }),
      // Entries in the recycle bin are still personal data until they are removed for good, and sealed
      // time capsules are written as they were sealed
      this.entryRepository
        .find({ where: { userId }, order: { date: 'ASC', index: 'ASC' }, withDeleted: true })
        .then((loaded) => this.timeCapsules.reveal(loaded)),
      this.revisionRepository.find({ where: { userId }, order: { createdAt: 'ASC' } }),
      this.attachmentRepository.find({ where: { userId }, order: { createdAt: 'ASC' } }),
      this.settingRepository.find({ where: { userId } }),
      this.collectSocialData(userId),
      this.collectMemoirData(userId),
      this.yearReviewMoodRepository.find({ where: { userId }, order: { year: 'ASC', createdAt: 'ASC' } }),
      this.savedSearchRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } }),
      this.lifeEraRepository.find({ where: { userId }, order: { startDate: 'ASC', id: 'ASC' } }),
      collectPeopleForDownload(this.personRepository, userId),
      this.onThisDayEmailRepository.findOne({ where: { userId } }),
      this.monthlyRecapEmailRepository.findOne({ where: { userId } }),
      this.timeCapsuleRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } }),
      // The token's hash is never selected; the token itself was never kept
      this.shareLinkRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } }),
      this.composerDraftRepository.findOne({ where: { userId } }),
      this.accountActivity.listForDownload(userId),
      this.accountActivity.newBrowserEmailEnabled(userId),
      this.weeklyReflectionRepository.find({ where: { userId }, order: { weekEnd: 'ASC', id: 'ASC' } }),
      // The token's hash is never selected; the token itself was never kept
      this.accessTokenRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } }),
      this.writingReminderEmailRepository.findOne({ where: { userId } }),
      this.calendarEventRepository.find({ where: { userId }, order: { createdAt: 'ASC', id: 'ASC' } }),
      this.yearReviewEmailRepository.findOne({ where: { userId } }),
      collectAudiences(this.entryRepository, userId),
      // Whether an admin turned AI off for the writer, and when it changed; never who nor why
      collectAiAccessForDownload(this.entryRepository, userId),
      collectPushDevicesForDownload(this.writingReminderEmailRepository, userId),
      collectAiChatsForDownload(this.entryRepository, userId),
      collectSharedDiariesForDownload(this.entryRepository, userId),
      collectEntryDiariesForDownload(this.entryRepository, userId),
      collectLifeErpForDownload(this.entryRepository, userId),
      collectLifeScalesForDownload(this.entryRepository, userId),
      collectLifeCheckInReminderForDownload(this.entryRepository, userId),
      collectLifeCheckInReflectionsForDownload(this.entryRepository, userId),
    ]);

    const safeUser = user
      ? {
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
          timeZone: user.timeZone, weekStart: user.weekStart,
          deviceTimeZone: user.deviceTimeZone,
          deviceWeekStart: user.deviceWeekStart,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        }
      : null;

    return {
      exportedAt: new Date().toISOString(),
      user: safeUser,
      diaries: diaries.map((diary) => ({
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
      entries: entries.map((entry) => ({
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
        audience: audiences.byEntry.get(entry.id) ?? null,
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
      sharedDiaries,
      // The other diaries the writer's entries are shown in besides their home (ADR 0027)
      entryDiaries,
      // The lists of approved followers the writer shares entries with
      readerLists: audiences.readerLists,
      revisions: revisions.map((revision) => ({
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
      attachments: attachments.map((attachment) => ({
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
      settings: settings
        .filter((setting) => isExportableSettingKey(setting.key))
        .map((setting) => ({ key: setting.key, value: setting.value, updatedAt: setting.updatedAt })),
      aiAccess,
      // The writer's chats with the AI about their entries, one per entry; the copies they shared are in `sharedAiChats`
      aiChats,
      ...social,
      memoir,
      yearReviewMoods: yearReviewMoods.map((mood) => ({
        year: mood.year,
        diaryId: mood.diaryId,
        months: mood.months,
        summary: mood.summary,
        analyzedEntries: mood.analyzedEntries,
        generatedAt: mood.createdAt,
      })),
      weeklyReflections: weeklyReflections.map((reflection) => ({
        diaryId: reflection.diaryId,
        weekStart: reflection.weekStart,
        weekEnd: reflection.weekEnd,
        themes: reflection.themes,
        summary: reflection.summary,
        question: reflection.question,
        analyzedEntries: reflection.analyzedEntries,
        generatedAt: reflection.createdAt,
      })),
      savedSearches: savedSearches.map((saved) => ({
        name: saved.name,
        diaryId: saved.diaryId,
        filters: saved.filters,
        createdAt: saved.createdAt,
        updatedAt: saved.updatedAt,
      })),
      // The ID is what a saved search's `eraId` filter refers to
      lifeEras: lifeEras.map((era) => ({
        id: era.id,
        name: era.name,
        startDate: era.startDate,
        endDate: era.endDate,
        color: era.color,
        emoji: era.emoji,
        note: era.note,
        createdAt: era.createdAt,
        updatedAt: era.updatedAt,
      })),
      // Life ERP: areas, sub-areas, metrics and their values, and the scale presets ratings share (ADR 0029)
      lifeErp,
      lifeErpScales,
      // The check-in reminder (slice 7): its hour, zone, email and devices switches
      lifeCheckInReminder,
      // The check-ins' reflections (slice 8): each entry kept with the day of its check-in
      lifeCheckInReflections,
      people,
      onThisDayEmail: exportOptInEmail(onThisDayEmail),
      monthlyRecapEmail: exportOptInEmail(monthlyRecapEmail),
      writingReminderEmail: exportOptInEmail(writingReminderEmail),
      // The devices the writing reminder comes to: each one's push service, browser and system, never its address or keys
      writingReminderDevices: pushDevices,
      yearReviewEmail: exportOptInEmail(yearReviewEmail),
      // When each time capsule was sealed for and when it opened; a sealed one's text is with its entry
      timeCapsules: capsules.map((capsule) => ({
        entryId: capsule.entryId,
        opensOn: capsule.opensOn,
        openHour: capsule.openHour,
        timeZone: capsule.timeZone,
        openAt: capsule.openAt,
        openedAt: capsule.openedAt,
        sealedAt: capsule.createdAt,
      })),
      // Private share links, without their tokens: what each shares, until when, and how often it was read
      shareLinks: shareLinks.map((link) => ({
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
      composerDraft: composerDraft
        ? {
            title: composerDraft.title,
            content: composerDraft.content,
            tags: composerDraft.tags,
            format: composerDraft.format,
            mood: composerDraft.mood,
            feelings: composerDraft.feelings,
            revision: composerDraft.revision,
            createdAt: composerDraft.createdAt,
            updatedAt: composerDraft.updatedAt,
          }
        : null,
      // The past year's sign-ins and security changes, with browser and system names only
      accountActivity: {
        newBrowserEmail,
        events: accountEvents.map(({ kind, browser, system, createdAt }) => ({ kind, browser, system, createdAt })),
      },
      // Personal access tokens for the public API: names, scopes and dates, never a token or its hash
      accessTokens: accessTokens.map(({ name, tokenHint, scopes, timeZone, expiresAt, lastUsedAt, createdAt }) => ({
        name, hint: tokenHint, scopes, timeZone, expiresAt, lastUsedAt, createdAt,
      })),
      // The events of the imported calendar files, a repeating one with how it repeats
      calendarEvents: calendarEvents.map(({ uid, summary, location, allDay, startsAt, endsAt, startDate, endDate, recurrence, createdAt, updatedAt }) => ({
        uid, summary, location, allDay, startsAt, endsAt, startDate, endDate, recurrence, importedAt: createdAt, updatedAt,
      })),
    };
  }

  private async collectMemoirData(userId: number) {
    const [program, answers, photoAnswers] = await Promise.all([
      this.memoirProgramRepository.findOne({ where: { userId } }),
      this.memoirAnswerRepository.find({ where: { userId }, order: { createdAt: 'ASC' } }),
      this.memoirPhotoAnswerRepository.find({ where: { userId }, order: { createdAt: 'ASC', entryId: 'ASC' } }),
    ]);

    const snoozes = program
      ? await this.memoirSnoozeRepository.find({ where: { programId: program.id }, order: { snoozedUntil: 'ASC' } })
      : [];

    return {
      program: program
        ? {
            diaryId: program.diaryId,
            status: program.status,
            emailEnabled: program.emailEnabled,
            deliveryWeekday: program.deliveryWeekday,
            timeZone: program.timeZone,
            themes: program.themes,
            currentQuestionId: program.currentQuestionId,
            nextDeliveryAt: program.nextDeliveryAt,
            lastEmailedAt: program.lastEmailedAt,
            startedAt: program.createdAt,
            setAside: snoozes.map(({ questionId, snoozedUntil }) => ({ questionId, snoozedUntil })),
          }
        : null,
      answers: answers.map((answer) => ({
        questionId: answer.questionId,
        entryId: answer.entryId,
        answeredAt: answer.createdAt,
      })),
      photoAnswers: photoAnswers.map((answer) => ({ entryId: answer.entryId, answeredAt: answer.createdAt })),
    };
  }

  private async collectSocialData(userId: number) {
    const order = { createdAt: 'ASC' } as const;
    const [follows, topics, comments, entryLikes, commentLikes, savedEntries, mutes, blocks, conversations, moderation, sharedAiChats] = await Promise.all([
      this.followRepository.find({
        where: { followerId: userId },
        relations: { followed: true },
        order,
      }),
      this.topicFollowRepository.find({ where: { userId }, order }),
      this.commentRepository.find({ where: { userId }, order }),
      this.entryLikeRepository.find({ where: { userId }, order }),
      this.commentLikeRepository.find({ where: { userId }, order }),
      this.savedEntryRepository.find({ where: { userId }, order }),
      this.muteRepository.find({ where: { userId }, relations: { muted: true }, order }),
      this.blockRepository.find({ where: { blockerId: userId }, relations: { blocked: true }, order }),
      this.followRepository.query(CONVERSATIONS_DOWNLOAD_SQL, [userId]) as Promise<ConversationDownloadRow[]>,
      collectModerationForDownload(this.followRepository, userId),
      collectSharedAiChatsForDownload(this.followRepository, userId),
    ]);

    return {
      following: follows.filter((follow) => follow.status !== 'pending').map((follow) => ({
        userId: follow.followedId,
        username: follow.followed.username,
        followedAt: follow.createdAt,
      })),
      // Requests to follow writers who approve their followers, still waiting for them
      followRequests: follows.filter((follow) => follow.status === 'pending').map((follow) => ({
        userId: follow.followedId,
        username: follow.followed.username,
        requestedAt: follow.createdAt,
      })),
      followedTopics: topics.map((topic) => ({ tag: topic.tag, followedAt: topic.createdAt })),
      mutedWriters: mutes.map((mute) => ({
        userId: mute.mutedId,
        username: mute.muted.username,
        mutedAt: mute.createdAt,
      })),
      blockedWriters: blocks.map((block) => ({
        userId: block.blockedId,
        username: block.blocked.username,
        blockedAt: block.createdAt,
      })),
      comments: comments.map((comment) => ({
        id: comment.id,
        entryId: comment.entryId,
        content: comment.content,
        createdAt: comment.createdAt,
        // The entry's writer hid it: only they and you see it
        hiddenAt: comment.hiddenAt,
      })),
      likes: {
        entries: entryLikes.map((like) => ({ entryId: like.entryId, likedAt: like.createdAt })),
        comments: commentLikes.map((like) => ({ commentId: like.commentId, likedAt: like.createdAt })),
      },
      savedEntries: savedEntries.map((saved) => ({ entryId: saved.entryId, savedAt: saved.createdAt })),
      // Messages with other writers, both ways
      conversations: exportConversations(conversations, userId),
      // Reports about the writer's entries and moderation decisions, never who reported; and the reports they sent
      moderation,
      sharedAiChats, // The AI chats the writer shared under their entries, and their likes and comments on others'
    };
  }
}
