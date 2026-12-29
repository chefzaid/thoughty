import { accountActivityProvider } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  Attachment,
  CommentLike,
  Diary,
  Entry,
  EntryComment,
  EntryLike,
  EntryRevision,
  MemoirAnswer,
  YearReviewMood, WeeklyReflection, PersonalAccessToken, WritingReminderEmail, MemoirPhotoAnswer, CalendarEvent, YearReviewEmail,
  SavedSearch,
  LifeEra,
  Person,
  MemoirProgram,
  MemoirSnooze,
  OnThisDayEmail,
  MonthlyRecapEmail,
  TimeCapsule,
  ShareLink, ComposerDraft, SavedEntry, TopicFollow, UserMute, UserBlock,
  Setting,
  User,
  UserFollow,
} from '@/database/entities';
import { UserDataExportService } from './user-data-export.service';
import { noTimeCapsules } from '@/modules/time-capsules/time-capsules.test-helpers';

describe('UserDataExportService', () => {
  let service: UserDataExportService;
  let settingRepository: any;
  let userRepository: any;
  let diaryRepository: any;
  let entryRepository: any;
  let revisionRepository: any;
  let attachmentRepository: any;
  let followRepository: any;
  let commentRepository: any;
  let entryLikeRepository: any;
  let commentLikeRepository: any;
  let memoirProgramRepository: any;
  let memoirAnswerRepository: any;
  let memoirSnoozeRepository: any;
  let yearReviewMoodRepository: any;
  let savedSearchRepository: any;
  let lifeEraRepository: any;
  let personRepository: any;
  let onThisDayEmailRepository: any;
  let monthlyRecapEmailRepository: any;

  beforeEach(async () => {
    settingRepository = { find: jest.fn() };
    userRepository = { findOne: jest.fn() };
    diaryRepository = { find: jest.fn() };
    entryRepository = { find: jest.fn(), query: jest.fn().mockResolvedValue([{ locked: false }]) };
    revisionRepository = { find: jest.fn() };
    attachmentRepository = { find: jest.fn() };
    followRepository = { find: jest.fn().mockResolvedValue([]), query: jest.fn().mockResolvedValue([]) };
    commentRepository = { find: jest.fn().mockResolvedValue([]) };
    entryLikeRepository = { find: jest.fn().mockResolvedValue([]) };
    commentLikeRepository = { find: jest.fn().mockResolvedValue([]) };
    memoirProgramRepository = { findOne: jest.fn().mockResolvedValue(null) };
    memoirAnswerRepository = { find: jest.fn().mockResolvedValue([]) };
    memoirSnoozeRepository = { find: jest.fn().mockResolvedValue([]) };
    yearReviewMoodRepository = { find: jest.fn().mockResolvedValue([]) };
    savedSearchRepository = { find: jest.fn().mockResolvedValue([]) };
    lifeEraRepository = { find: jest.fn().mockResolvedValue([]) };
    personRepository = { query: jest.fn().mockResolvedValue([]) };
    onThisDayEmailRepository = { findOne: jest.fn().mockResolvedValue(null) };
    monthlyRecapEmailRepository = { findOne: jest.fn().mockResolvedValue(null) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserDataExportService,
        { provide: getRepositoryToken(Setting), useValue: settingRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Diary), useValue: diaryRepository },
        { provide: getRepositoryToken(Entry), useValue: entryRepository },
        { provide: getRepositoryToken(EntryRevision), useValue: revisionRepository },
        { provide: getRepositoryToken(Attachment), useValue: attachmentRepository },
        { provide: getRepositoryToken(UserFollow), useValue: followRepository },
        { provide: getRepositoryToken(EntryComment), useValue: commentRepository },
        { provide: getRepositoryToken(EntryLike), useValue: entryLikeRepository },
        { provide: getRepositoryToken(CommentLike), useValue: commentLikeRepository },
        { provide: getRepositoryToken(MemoirProgram), useValue: memoirProgramRepository },
        { provide: getRepositoryToken(MemoirAnswer), useValue: memoirAnswerRepository },
        { provide: getRepositoryToken(MemoirSnooze), useValue: memoirSnoozeRepository },
        { provide: getRepositoryToken(YearReviewMood), useValue: yearReviewMoodRepository },
        { provide: getRepositoryToken(SavedSearch), useValue: savedSearchRepository },
        { provide: getRepositoryToken(LifeEra), useValue: lifeEraRepository },
        { provide: getRepositoryToken(Person), useValue: personRepository },
        { provide: getRepositoryToken(OnThisDayEmail), useValue: onThisDayEmailRepository },
        { provide: getRepositoryToken(MonthlyRecapEmail), useValue: monthlyRecapEmailRepository },
        { provide: getRepositoryToken(TimeCapsule), useValue: { find: jest.fn().mockResolvedValue([]) } },
        noTimeCapsules(),
        accountActivityProvider(),
        ...[ShareLink, ComposerDraft, SavedEntry, TopicFollow, UserMute, UserBlock, WeeklyReflection, PersonalAccessToken, WritingReminderEmail, MemoirPhotoAnswer, CalendarEvent, YearReviewEmail].map((entity) => ({ provide: getRepositoryToken(entity), useValue: { find: jest.fn().mockResolvedValue([]), findOne: jest.fn().mockResolvedValue(null), query: jest.fn().mockResolvedValue([]) } })),
      ],
    }).compile();

    service = module.get<UserDataExportService>(UserDataExportService);
  });

  afterEach(() => jest.clearAllMocks());

  it('should return all user data', async () => {
    userRepository.findOne.mockResolvedValue({
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      authProvider: 'local',
      avatarUrl: null,
      emailVerified: true,
      passwordHash: 'hashed',
      resetToken: 'token',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-06-01'),
    });
    diaryRepository.find.mockResolvedValue([
      {
        id: 1,
        name: 'My Diary',
        icon: '📓',
        color: '#E76F51',
        visibility: 'private',
        isDefault: true,
        position: 0,
        goalType: 'entries_per_week',
        goalTarget: 3, defaultTemplateId: 'builtin-gratitude',
        createdAt: new Date('2024-01-01'),
      },
    ]);
    entryRepository.find.mockResolvedValue([
      {
        id: 1,
        diaryId: 1,
        date: '2024-01-15',
        index: 1,
        content: 'Hello',
        tags: ['tag1'],
        format: 'plaintext',
        visibility: 'private',
        isFavorite: false,
        createdAt: new Date('2024-01-15'),
        deletedAt: null,
        rereadOn: '2026-11-07',
      },
      {
        id: 2,
        diaryId: 1,
        date: '2024-01-16',
        index: 1,
        content: 'Deleted yesterday',
        tags: [],
        format: 'plaintext',
        visibility: 'private',
        isFavorite: false,
        createdAt: new Date('2024-01-16'),
        deletedAt: new Date('2024-02-01T08:00:00Z'),
        importedAt: new Date('2024-01-16T09:00:00Z'),
      },
    ]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([
      {
        id: 3,
        entryId: 1,
        originalFilename: 'voice.mp3',
        mimetype: 'audio/mpeg',
        size: 2048,
        transcript: 'Portable transcript',
        transcribedAt: new Date('2024-01-15T10:05:00Z'),
        createdAt: new Date('2024-01-15T10:00:00Z'),
      },
      { id: 4, entryId: 1, originalFilename: 'beach.mp4', mimetype: 'video/mp4', size: 4096, posterFilename: 'poster-key.jpg' },
    ]);
    settingRepository.find.mockResolvedValue([
      { key: 'theme', value: 'dark', updatedAt: new Date('2024-01-01') },
    ]);
    followRepository.find.mockResolvedValue([
      {
        followerId: 1,
        followedId: 2,
        createdAt: new Date('2024-02-01'),
        followed: { id: 2, username: 'maya', email: 'maya@example.com' },
      },
    ]);
    commentRepository.find.mockResolvedValue([
      { id: 9, entryId: 40, userId: 1, content: 'Lovely', createdAt: new Date('2024-03-01') },
    ]);
    entryLikeRepository.find.mockResolvedValue([
      { entryId: 40, userId: 1, createdAt: new Date('2024-03-02') },
    ]);
    commentLikeRepository.find.mockResolvedValue([
      { commentId: 12, userId: 1, createdAt: new Date('2024-03-03') },
    ]);

    const result = await service.downloadData(1);

    expect(result.exportedAt).toBeDefined();
    expect(result.user).toEqual(
      expect.objectContaining({ id: 1, username: 'testuser', email: 'test@example.com' }),
    );
    expect(result.diaries).toHaveLength(1);
    expect(result.diaries).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#E76F51', goalType: 'entries_per_week', goalTarget: 3, defaultTemplateId: 'builtin-gratitude' })]),
    );
    expect(entryRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 1 }, withDeleted: true }));
    expect(result.entries).toEqual([
      expect.objectContaining({ id: 1, deletedAt: null, rereadOn: '2026-11-07' }),
      expect.objectContaining({ id: 2, deletedAt: new Date('2024-02-01T08:00:00Z'), importedAt: new Date('2024-01-16T09:00:00Z') }),
    ]);
    expect(result.revisions).toHaveLength(0);
    expect(result.attachments).toEqual([
      expect.objectContaining({
        id: 3,
        transcript: 'Portable transcript',
        transcribedAt: new Date('2024-01-15T10:05:00Z'),
        hasPosterFrame: false,
      }),
      expect.objectContaining({ id: 4, mimetype: 'video/mp4', hasPosterFrame: true }),
    ]);
    // Storage keys never leave the server
    expect(JSON.stringify(result.attachments)).not.toContain('poster-key');
    expect(result.settings).toHaveLength(1);
    expect(result.following).toEqual([
      { userId: 2, username: 'maya', followedAt: new Date('2024-02-01') },
    ]);
    expect(result.comments).toEqual([
      { id: 9, entryId: 40, content: 'Lovely', createdAt: new Date('2024-03-01') },
    ]);
    expect(result.likes).toEqual({
      entries: [{ entryId: 40, likedAt: new Date('2024-03-02') }],
      comments: [{ commentId: 12, likedAt: new Date('2024-03-03') }],
    });
    expect(result.memoir).toEqual({ program: null, answers: [], photoAnswers: [] });
    expect(commentRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 1 } }));
    expect(followRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { followerId: 1 } }));
  });

  it('includes the guided memoir program and which entries answer which questions', async () => {
    userRepository.findOne.mockResolvedValue(null);
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    settingRepository.find.mockResolvedValue([]);
    // Exported as stored, apart from the row's own keys and its creation date as `startedAt`
    const programFields = {
      diaryId: 6,
      status: 'active',
      emailEnabled: true,
      deliveryWeekday: 0,
      timeZone: 'Europe/Paris',
      themes: ['migration'],
      currentQuestionId: 'childhood-play',
      nextDeliveryAt: new Date('2026-10-25T08:00:00Z'),
      lastEmailedAt: null,
    };
    memoirProgramRepository.findOne.mockResolvedValue({ id: 4, userId: 1, ...programFields, createdAt: new Date('2026-10-04T15:20:00Z') });
    memoirAnswerRepository.find.mockResolvedValue([{ userId: 1, questionId: 'childhood-home', entryId: 81, createdAt: new Date('2026-10-05T09:00:00Z') }]);
    memoirSnoozeRepository.find.mockResolvedValue([{ programId: 4, questionId: 'work-path', snoozedUntil: '2026-11-22', createdAt: new Date() }]);

    const result = await service.downloadData(1);

    expect(result.memoir).toEqual({
      program: {
        ...programFields,
        startedAt: new Date('2026-10-04T15:20:00Z'),
        setAside: [{ questionId: 'work-path', snoozedUntil: '2026-11-22' }],
      },
      answers: [{ questionId: 'childhood-home', entryId: 81, answeredAt: new Date('2026-10-05T09:00:00Z') }],
      photoAnswers: [],
    });
    expect(memoirAnswerRepository.find).toHaveBeenCalledWith({ where: { userId: 1 }, order: { createdAt: 'ASC' } });
    expect(memoirSnoozeRepository.find).toHaveBeenCalledWith({ where: { programId: 4 }, order: { snoozedUntil: 'ASC' } });
  });

  it('includes the mood readings saved with year reviews', async () => {
    for (const repository of [diaryRepository, entryRepository, revisionRepository, attachmentRepository, settingRepository]) {
      repository.find.mockResolvedValue([]);
    }
    yearReviewMoodRepository.find.mockResolvedValue([{
      userId: 1,
      year: 2025,
      diaryId: null,
      months: [{ month: '2025-01', mood: 'hopeful', valence: 1 }],
      summary: 'A hopeful start.',
      analyzedEntries: 4,
      createdAt: new Date('2026-01-02T10:00:00Z'),
    }]);

    const result = await service.downloadData(1);

    expect(result.yearReviewMoods).toEqual([
      {
        year: 2025,
        diaryId: null,
        months: [{ month: '2025-01', mood: 'hopeful', valence: 1 }],
        summary: 'A hopeful start.',
        analyzedEntries: 4,
        generatedAt: new Date('2026-01-02T10:00:00Z'),
      },
    ]);
    expect(yearReviewMoodRepository.find).toHaveBeenCalledWith({ where: { userId: 1 }, order: { year: 'ASC', createdAt: 'ASC' } });
  });

  it('includes the saved searches with their filters and diary scope', async () => {
    for (const repository of [diaryRepository, entryRepository, revisionRepository, attachmentRepository, settingRepository]) {
      repository.find.mockResolvedValue([]);
    }
    const filters = {
      search: '', searchMode: 'keyword', sort: 'relevance', tags: ['family'], date: null,
      visibility: 'all', archiveStatus: 'active', favorites: true, mood: '',
    };
    savedSearchRepository.find.mockResolvedValue([
      {
        id: 3,
        userId: 1,
        name: 'Family favorites',
        diaryId: 2,
        filters,
        createdAt: new Date('2026-10-01T10:00:00Z'),
        updatedAt: new Date('2026-10-02T10:00:00Z'),
      },
    ]);

    const result = await service.downloadData(1);

    expect(result.savedSearches).toEqual([
      {
        name: 'Family favorites',
        diaryId: 2,
        filters,
        createdAt: new Date('2026-10-01T10:00:00Z'),
        updatedAt: new Date('2026-10-02T10:00:00Z'),
      },
    ]);
    expect(savedSearchRepository.find).toHaveBeenCalledWith({ where: { userId: 1 }, order: { createdAt: 'ASC', id: 'ASC' } });
  });

  it('includes the life eras with the ID saved searches refer to, without the owner', async () => {
    for (const repository of [diaryRepository, entryRepository, revisionRepository, attachmentRepository, settingRepository]) {
      repository.find.mockResolvedValue([]);
    }
    const createdAt = new Date('2026-10-01T10:00:00Z');
    lifeEraRepository.find.mockResolvedValue([
      { id: 4, userId: 1, name: 'University', startDate: '2010-09-01', endDate: null, color: '#2A9D8F', emoji: '🎓', note: 'Lyon', areaId: 3, state: 'Studying', rating: 4, createdAt, updatedAt: createdAt },
    ]);

    const result = await service.downloadData(1);

    expect(result.lifeEras).toEqual([
      { id: 4, name: 'University', startDate: '2010-09-01', endDate: null, color: '#2A9D8F', emoji: '🎓', note: 'Lyon', areaId: 3, state: 'Studying', rating: 4, createdAt, updatedAt: createdAt },
    ]);
    expect(lifeEraRepository.find).toHaveBeenCalledWith({ where: { userId: 1 }, order: { startDate: 'ASC', id: 'ASC' } });
  });

  it('includes the people with their handles, their dates, their reach-out reminder and last contact, the notes on them, their groups and the entries that mention them, recycle bin included', async () => {
    for (const repository of [diaryRepository, entryRepository, revisionRepository, attachmentRepository, settingRepository]) {
      repository.find.mockResolvedValue([]);
    }
    const createdAt = new Date('2026-10-01T10:00:00Z');
    personRepository.query.mockResolvedValue([
      { id: 12, name: 'Marie', handles: ['marie', 'marie-c'], entryIds: ['3', '9'], dates: [{ kind: 'birthday', label: null, month: 3, day: 14, year: 1992 }, { kind: 'anniversary', label: 'First met', month: '6', day: '2', year: null }], reachOutDays: '30', lastContactOn: '2026-11-03', notes: 'Loves Japanese novels.', groups: ['Friends'], createdAt, updatedAt: createdAt },
      { id: 13, name: 'Paul', handles: ['paul'], entryIds: [], dates: [], reachOutDays: null, lastContactOn: null, notes: null, groups: [], createdAt, updatedAt: createdAt },
    ]);

    const result = await service.downloadData(1);

    expect(result.people).toEqual([
      { id: 12, name: 'Marie', handles: ['marie', 'marie-c'], dates: [{ kind: 'birthday', label: null, month: 3, day: 14, year: 1992 }, { kind: 'anniversary', label: 'First met', month: 6, day: 2, year: null }], reachOutDays: 30, lastContactOn: '2026-11-03', notes: 'Loves Japanese novels.', groups: ['Friends'], entryIds: [3, 9], createdAt, updatedAt: createdAt },
      { id: 13, name: 'Paul', handles: ['paul'], dates: [], reachOutDays: null, lastContactOn: null, notes: null, groups: [], entryIds: [], createdAt, updatedAt: createdAt },
    ]);
    expect(personRepository.query).toHaveBeenCalledWith(expect.stringContaining('FROM people p'), [1]);
  });

  it('should exclude sensitive fields from user data', async () => {
    userRepository.findOne.mockResolvedValue({
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      authProvider: 'local',
      avatarUrl: null,
      emailVerified: true,
      passwordHash: 'secret-hash',
      resetToken: 'secret-token',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-06-01'),
    });
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    settingRepository.find.mockResolvedValue([]);

    const result = await service.downloadData(1);
    const user = result.user as Record<string, unknown>;

    expect(user.passwordHash).toBeUndefined();
    expect(user.resetToken).toBeUndefined();
    // A placeholder stands for no address
    userRepository.findOne.mockResolvedValue({ id: 1, username: 'testuser', email: 'user-1@invalid' });
    expect(((await service.downloadData(1)).user as Record<string, unknown>).email).toBeNull();
  });

  it('should include all settings in export', async () => {
    userRepository.findOne.mockResolvedValue({
      id: 1,
      username: 'u',
      email: 'e',
      authProvider: 'local',
      avatarUrl: null,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    settingRepository.find.mockResolvedValue([
      { key: 'theme', value: 'dark', updatedAt: new Date() },
      { key: 'openRouterModel', value: 'openai/gpt-4o', updatedAt: new Date() },
    ]);

    const result = await service.downloadData(1);
    const settings = result.settings as Array<{ key: string }>;

    expect(settings).toHaveLength(2);
    expect(settings[0].key).toBe('theme');
    expect(settings[1].key).toBe('openRouterModel');
  });

  it('excludes encrypted credentials from user data exports', async () => {
    userRepository.findOne.mockResolvedValue(null);
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    settingRepository.find.mockResolvedValue([
      { key: 'theme', value: 'dark', updatedAt: new Date() },
      { key: 'openRouterApiKey', value: 'ciphertext', updatedAt: new Date() },
    ]);

    const result = await service.downloadData(1);

    expect(result.settings).toEqual([expect.objectContaining({ key: 'theme', value: 'dark' })]);
  });

  it('says a cloud provider is connected without exporting its tokens or internal state', async () => {
    userRepository.findOne.mockResolvedValue(null);
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    const updatedAt = new Date();
    settingRepository.find.mockResolvedValue(
      [
        'cloud_google_drive_access_token',
        'cloud_google_drive_refresh_token',
        'cloud_google_drive_expires_at',
        'cloud_google_drive_last_sync_hash',
        'cloud_google_drive_connected_at',
        'cloud_google_drive_sync_enabled',
        'cloud_google_drive_sync_frequency',
        'cloud_google_drive_sync_time_zone',
        'cloud_google_drive_last_sync_at',
        'io_dateFormat',
        'legacyUnknownSetting',
      ].map((key) => ({ key, value: 'v', updatedAt })),
    );

    const result = await service.downloadData(1);
    const keys = (result.settings as Array<{ key: string }>).map((setting) => setting.key);

    expect(keys).toEqual([
      'cloud_google_drive_connected_at',
      'cloud_google_drive_sync_enabled',
      'cloud_google_drive_sync_frequency',
      'cloud_google_drive_sync_time_zone',
      'cloud_google_drive_last_sync_at',
      'io_dateFormat',
    ]);
  });

  it('should handle null user gracefully', async () => {
    userRepository.findOne.mockResolvedValue(null);
    diaryRepository.find.mockResolvedValue([]);
    entryRepository.find.mockResolvedValue([]);
    revisionRepository.find.mockResolvedValue([]);
    attachmentRepository.find.mockResolvedValue([]);
    settingRepository.find.mockResolvedValue([]);

    const result = await service.downloadData(1);

    expect(result.user).toBeNull();
  });
});
