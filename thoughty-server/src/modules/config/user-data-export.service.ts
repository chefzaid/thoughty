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
import { ContentLockedException, holdsLockedContent, isContentUnlocked } from '@/common/content-lock';
import { apiError } from '@/common/errors';
import { AccountActivityService } from '@/modules/auth/account-activity/account-activity.service';
import { collectAudiences } from './user-data-export.helpers';
import { collectMemoirForDownload, collectSocialForDownload } from './user-data-export.collectors';
import { buildUserDataDownload } from './user-data-export.mapper';
import { collectAiAccessForDownload } from '@/modules/admin/ai-access-download';
import { collectAiChatsForDownload } from '@/modules/ai/ai-chat-download';
import { collectPushDevicesForDownload } from '@/modules/push-notifications/push-download';
import { collectSharedDiariesForDownload } from '@/modules/shared-diaries/shared-diaries-download';
import { collectEntryDiariesForDownload } from '@/modules/entry-diaries/entry-diaries-download';
import { collectLifeForDownload } from '@/modules/life/life-download';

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

    const [
      user, diaries, entries, revisions, attachments, settings, social, memoir,
      yearReviewMoods, savedSearches, lifeEras, people, onThisDayEmail, monthlyRecapEmail,
      capsules, shareLinks, composerDraft, accountEvents, newBrowserEmail, weeklyReflections,
      accessTokens, writingReminderEmail, calendarEvents, yearReviewEmail, audiences,
      aiAccess, pushDevices, aiChats, sharedDiaries, entryDiaries, life,
    ] = await Promise.all([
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
      collectSocialForDownload(
        {
          follow: this.followRepository,
          topicFollow: this.topicFollowRepository,
          comment: this.commentRepository,
          entryLike: this.entryLikeRepository,
          commentLike: this.commentLikeRepository,
          savedEntry: this.savedEntryRepository,
          mute: this.muteRepository,
          block: this.blockRepository,
        },
        userId,
      ),
      collectMemoirForDownload(
        {
          program: this.memoirProgramRepository,
          answer: this.memoirAnswerRepository,
          photoAnswer: this.memoirPhotoAnswerRepository,
          snooze: this.memoirSnoozeRepository,
        },
        userId,
      ),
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
      collectLifeForDownload(this.entryRepository, userId),
    ]);

    return buildUserDataDownload({
      user, diaries, entries, revisions, attachments, settings, social, memoir,
      yearReviewMoods, savedSearches, lifeEras, people, onThisDayEmail, monthlyRecapEmail,
      capsules, shareLinks, composerDraft, accountEvents, newBrowserEmail, weeklyReflections,
      accessTokens, writingReminderEmail, calendarEvents, yearReviewEmail, audiences,
      aiAccess, pushDevices, aiChats, sharedDiaries, entryDiaries, life,
    });
  }
}
