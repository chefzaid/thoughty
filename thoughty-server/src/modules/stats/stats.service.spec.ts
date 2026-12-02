import { entryInDiarySql } from '@/common/entry-diaries';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { StatsService } from './stats.service';
import { Entry } from '@/database/entities';
import { StatsJournalAnalysisService } from './stats-journal-analysis.service';
import { StatsCorrelationService } from './stats-correlation.service';
import { StatsMoodService } from './stats-mood.service';
import { StatsGoalService } from './stats-goal.service';
import { StatsWritingTimesService } from './stats-writing-times.service';
import { StatsRecordsService } from './stats-records.service';
import { StatsTopWordsService } from './stats-top-words.service';
import { StatsWritersService } from './stats-writers.service';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { sharedDiaryAccessStub } from '@/modules/shared-diaries/shared-diaries.test-helpers';

describe('StatsService', () => {
  let service: StatsService;
  let entryRepository: any;
  let statsJournalAnalysisService: { analyze: jest.Mock };
  let statsCorrelationService: { analyze: jest.Mock };
  let statsMoodService: { analyze: jest.Mock };
  let statsGoalService: { analyze: jest.Mock };
  let statsWritingTimesService: { analyze: jest.Mock };
  let statsRecordsService: { analyze: jest.Mock };
  let statsTopWordsService: { analyze: jest.Mock };
  let statsWritersService: { analyze: jest.Mock };
  let sharedDiaries: ReturnType<typeof sharedDiaryAccessStub>;

  beforeEach(async () => {
    const mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(100),
      getRawMany: jest.fn().mockResolvedValue([]),
      getRawOne: jest.fn().mockResolvedValue({ totalWords: '0' }),
      getMany: jest.fn().mockResolvedValue([]),
    };

    entryRepository = {
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    statsJournalAnalysisService = {
      analyze: jest.fn().mockResolvedValue(null),
    };
    statsCorrelationService = {
      analyze: jest.fn().mockResolvedValue({
        analyzedEntries: 0,
        entryConnections: [],
        tagConnections: [],
      }),
    };

    statsMoodService = {
      analyze: jest.fn().mockResolvedValue({
        recordedEntries: 0,
        averageMood: null,
        levels: [0, 0, 0, 0, 0],
        months: [],
        weekdays: [],
        topFeelings: [],
        goodMoodTags: [],
        lowMoodTags: [],
      }),
    };

    statsGoalService = { analyze: jest.fn().mockResolvedValue([]) };
    statsWritingTimesService = {
      analyze: jest.fn().mockResolvedValue({ hours: Array.from({ length: 24 }, () => 0), weekdays: [0, 0, 0, 0, 0, 0, 0], untimedImports: 0 }),
    };

    statsRecordsService = {
      analyze: jest.fn().mockResolvedValue({
        longestEntry: null,
        busiestDay: null,
        longestStreak: null,
        earliestEntry: null,
        latestEntry: null,
        firstEntry: null,
      }),
    };

    statsTopWordsService = { analyze: jest.fn().mockResolvedValue({ month: '2026-03', words: [] }) };
    statsWritersService = { analyze: jest.fn().mockResolvedValue([]) };
    sharedDiaries = sharedDiaryAccessStub();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StatsService,
        { provide: getRepositoryToken(Entry), useValue: entryRepository },
        { provide: StatsJournalAnalysisService, useValue: statsJournalAnalysisService },
        { provide: StatsCorrelationService, useValue: statsCorrelationService },
        { provide: StatsMoodService, useValue: statsMoodService },
        { provide: StatsGoalService, useValue: statsGoalService },
        { provide: StatsWritingTimesService, useValue: statsWritingTimesService },
        { provide: StatsRecordsService, useValue: statsRecordsService },
        { provide: StatsTopWordsService, useValue: statsTopWordsService },
        { provide: StatsWritersService, useValue: statsWritersService },
        { provide: SharedDiaryAccessService, useValue: sharedDiaries },
      ],
    }).compile();

    service = module.get<StatsService>(StatsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getStats', () => {
    it('should return complete stats object', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([
          { year: '2024', count: '50' },
          { year: '2023', count: '50' },
        ]) // perYear
        .mockResolvedValueOnce([
          { month: '2024-01', count: '25' },
          { month: '2024-02', count: '25' },
        ]) // perMonth
        .mockResolvedValueOnce([
          { day: '2024-02-20', count: '4' },
          { day: '2024-02-19', count: '3' },
        ]) // perDay
        .mockResolvedValueOnce([
          { tag: 'happy', count: '30' },
          { tag: 'sad', count: '20' },
        ]) // perTag
        .mockResolvedValueOnce([{ year: '2024', tag: 'happy', count: '20' }]) // tagsPerYear
        .mockResolvedValueOnce([{ month: '2024-01', tag: 'happy', count: '10' }]); // tagsPerMonth
      mockQb.getRawOne.mockResolvedValue({ totalWords: '12345' });

      const result = await service.getStats(1);

      expect(result).toHaveProperty('totalThoughts');
      expect(result).toHaveProperty('averageWordsPerEntry');
      expect(result).toHaveProperty('averageReadingTimeMinutes');
      expect(result).toHaveProperty('uniqueTagsCount');
      expect(result).toHaveProperty('thoughtsPerYear');
      expect(result).toHaveProperty('thoughtsPerMonth');
      expect(result).toHaveProperty('thoughtsPerDay');
      expect(result).toHaveProperty('thoughtsPerTag');
      expect(result).toHaveProperty('tagsPerYear');
      expect(result).toHaveProperty('tagsPerMonth');
      expect(result).toHaveProperty('toneMoodAnalysis');
      expect(result).toHaveProperty('subjectAnalysis');
      expect(result).toHaveProperty('correlations');
    });

    it('should calculate totalThoughts correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(42);
      mockQb.getRawMany.mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.totalThoughts).toBe(42);
    });

    it('should calculate average word count and reading time correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(4);
      mockQb.getRawMany.mockResolvedValue([]);
      mockQb.getRawOne.mockResolvedValue({ totalWords: '805' });

      const result = await service.getStats(1);

      expect(result.averageWordsPerEntry).toBe(201);
      expect(result.averageReadingTimeMinutes).toBe(2);
    });

    it('should process thoughtsPerYear correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([
          { year: '2024', count: '60' },
          { year: '2023', count: '40' },
        ])
        .mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.thoughtsPerYear['2024']).toBe(60);
      expect(result.thoughtsPerYear['2023']).toBe(40);
    });

    it('should process thoughtsPerMonth correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([
          { month: '2024-01', count: '30' },
          { month: '2024-02', count: '25' },
        ])
        .mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.thoughtsPerMonth['2024-01']).toBe(30);
      expect(result.thoughtsPerMonth['2024-02']).toBe(25);
    });

    it('should process thoughtsPerDay correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([]) // perMonth
        .mockResolvedValueOnce([
          { day: '2024-02-20', count: '4', words: '1240' },
          { day: '2024-02-19', count: '2', words: 0 },
          { day: '2024-02-18', count: '1' },
        ])
        .mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.thoughtsPerDay['2024-02-20']).toBe(4);
      expect(result.thoughtsPerDay['2024-02-19']).toBe(2);
      // Words per day come from the same grouped query, for the same days
      expect(result.wordsPerDay).toEqual({ '2024-02-20': 1240, '2024-02-19': 0, '2024-02-18': 0 });
      expect(mockQb.addSelect).toHaveBeenCalledWith(expect.stringContaining('FILTER (WHERE e.sealed_until IS NULL)'), 'words');
    });

    it('should process thoughtsPerTag correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([]) // perMonth
        .mockResolvedValueOnce([]) // perDay
        .mockResolvedValueOnce([
          { tag: 'happy', count: '30' },
          { tag: 'productive', count: '25' },
          { tag: 'tired', count: '15' },
        ])
        .mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.thoughtsPerTag['happy']).toBe(30);
      expect(result.thoughtsPerTag['productive']).toBe(25);
      expect(result.uniqueTagsCount).toBe(3);
    });

    it('should process tagsPerYear correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([]) // perMonth
        .mockResolvedValueOnce([]) // perDay
        .mockResolvedValueOnce([]) // perTag
        .mockResolvedValueOnce([
          { year: '2024', tag: 'happy', count: '20' },
          { year: '2024', tag: 'sad', count: '10' },
          { year: '2023', tag: 'happy', count: '15' },
        ])
        .mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.tagsPerYear['2024']['happy']).toBe(20);
      expect(result.tagsPerYear['2024']['sad']).toBe(10);
      expect(result.tagsPerYear['2023']['happy']).toBe(15);
    });

    it('should process tagsPerMonth correctly', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(100);
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([]) // perMonth
        .mockResolvedValueOnce([]) // perDay
        .mockResolvedValueOnce([]) // perTag
        .mockResolvedValueOnce([]) // tagsPerYear
        .mockResolvedValueOnce([
          { month: '2024-01', tag: 'happy', count: '10' },
          { month: '2024-01', tag: 'sad', count: '5' },
          { month: '2024-02', tag: 'happy', count: '8' },
        ]);

      const result = await service.getStats(1);

      expect(result.tagsPerMonth['2024-01']['happy']).toBe(10);
      expect(result.tagsPerMonth['2024-01']['sad']).toBe(5);
      expect(result.tagsPerMonth['2024-02']['happy']).toBe(8);
    });

    it('should filter by diaryId when provided', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(50);
      mockQb.getRawMany.mockResolvedValue([]);

      await service.getStats(1, 1);

      expect(mockQb.andWhere).toHaveBeenCalledWith(entryInDiarySql('e', ':diaryId'), { diaryId: 1 });
      expect(statsCorrelationService.analyze).toHaveBeenCalledWith(1, 1, []);
      expect(statsMoodService.analyze).toHaveBeenCalledWith(1, 1, []);
    });

    it('measures writing goals up to the writer’s day, or the UTC day without one', async () => {
      const goal = { diaryId: 1, goalType: 'words_per_day', goalTarget: 300, progress: 120 };
      statsGoalService.analyze.mockResolvedValue([goal]);

      await expect(service.getStats(1, 1, '2026-10-27')).resolves.toEqual(expect.objectContaining({ goals: [goal] }));
      expect(statsGoalService.analyze).toHaveBeenCalledWith(1, 1, '2026-10-27');

      jest.useFakeTimers({ now: new Date('2026-03-04T23:30:00.000Z') });
      try {
        await service.getStats(1);
      } finally {
        jest.useRealTimers();
      }
      expect(statsGoalService.analyze).toHaveBeenLastCalledWith(1, undefined, '2026-03-04');
    });

    it('ranks the words of the diary’s month, in the writer’s month or the UTC one without it', async () => {
      const topWords = { month: '2026-10', words: [{ word: 'garden', count: 3 }] };
      statsTopWordsService.analyze.mockResolvedValue(topWords);

      await expect(service.getStats(1, 3, '2026-10-31')).resolves.toEqual(expect.objectContaining({ topWords }));
      expect(statsTopWordsService.analyze).toHaveBeenCalledWith(1, 3, '2026-10-31', []);

      jest.useFakeTimers({ now: new Date('2026-11-01T00:30:00.000Z') });
      try {
        await service.getStats(1);
      } finally {
        jest.useRealTimers();
      }
      expect(statsTopWordsService.analyze).toHaveBeenLastCalledWith(1, undefined, '2026-11-01', []);
    });

    it('reads the writing times in the diary and the writer’s time zone', async () => {
      const writingTimes = { hours: Array.from({ length: 24 }, (_, hour) => (hour === 21 ? 2 : 0)), weekdays: [0, 2, 0, 0, 0, 0, 0], untimedImports: 1 };
      statsWritingTimesService.analyze.mockResolvedValue(writingTimes);

      await expect(service.getStats(1, 3, '2026-10-27', 'Pacific/Pago_Pago')).resolves.toEqual(expect.objectContaining({ writingTimes }));
      expect(statsWritingTimesService.analyze).toHaveBeenCalledWith(1, 3, 'Pacific/Pago_Pago', []);

      await service.getStats(1);
      expect(statsWritingTimesService.analyze).toHaveBeenLastCalledWith(1, undefined, undefined, []);
    });

    it('counts a shared diary picked whole, with each writer’s share, and keeps the AI analysis to the writer’s own entries', async () => {
      sharedDiaries.shared.push(5);
      const writers = [{ id: 2, username: 'ben', avatarUrl: null, you: false, formerMember: false, entries: 3, words: 40 }];
      statsWritersService.analyze.mockResolvedValue(writers);
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(4);
      mockQb.getRawMany.mockResolvedValue([]);

      await expect(service.getStats(1, 5)).resolves.toEqual(expect.objectContaining({ writers }));
      expect(statsWritersService.analyze).toHaveBeenCalledWith(1, 5, [5]);
      expect(mockQb.where).toHaveBeenCalledWith(expect.stringContaining(':sharedDiaryIds'), { userId: 1, sharedDiaryIds: [5] });
      // The recent entries the AI reads: the writer's own
      expect(mockQb.where).toHaveBeenCalledWith('e.user_id = :userId', { userId: 1, sharedDiaryIds: [] });
      for (const stat of [statsCorrelationService, statsMoodService]) {
        expect(stat.analyze).toHaveBeenCalledWith(1, 5, [5]);
      }
      expect(statsGoalService.analyze).toHaveBeenCalledWith(1, 5, expect.any(String));
      // The personal records come from the writer's own entries per day
      expect(statsRecordsService.analyze).toHaveBeenCalledWith(1, 5, {}, undefined);

      // Another diary names no writers
      statsWritersService.analyze.mockClear();
      await expect(service.getStats(1, 6)).resolves.not.toHaveProperty('writers');
      expect(statsWritersService.analyze).not.toHaveBeenCalled();
    });

    it('finds the records in the diary, from its entries per day, in the writer’s time zone', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getRawMany
        .mockResolvedValueOnce([]) // perYear
        .mockResolvedValueOnce([]) // perMonth
        .mockResolvedValueOnce([{ day: '2026-10-27', count: '3' }, { day: '2026-10-26', count: '1' }])
        .mockResolvedValue([]);
      const records = {
        longestEntry: { entryId: 4, date: '2026-10-26', index: 1, words: 7 },
        busiestDay: { date: '2026-10-27', entries: 3 },
        longestStreak: { days: 2, startDate: '2026-10-26', endDate: '2026-10-27' },
        earliestEntry: { entryId: 5, date: '2026-10-27', index: 2, time: '06:45' },
        latestEntry: { entryId: 6, date: '2026-10-27', index: 1, time: '21:15' },
        firstEntry: { entryId: 4, date: '2026-10-26', index: 1 },
      };
      statsRecordsService.analyze.mockResolvedValue(records);

      await expect(service.getStats(1, 3, '2026-10-27', 'Pacific/Kiritimati')).resolves.toEqual(expect.objectContaining({ records }));
      expect(statsRecordsService.analyze).toHaveBeenCalledWith(1, 3, { '2026-10-27': 3, '2026-10-26': 1 }, 'Pacific/Kiritimati');
    });

    it('should include AI tone, mood, and subject analysis when available', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getRawMany.mockResolvedValue([]);
      mockQb.getMany.mockResolvedValue([
        { id: 9, content: 'I feel calm today.', date: '2024-02-20', tags: ['calm'] },
      ]);
      statsJournalAnalysisService.analyze.mockResolvedValue({
        toneMoodAnalysis: {
          dominantMood: 'calm',
          dominantTone: 'candid',
          moodBreakdown: { calm: 1 },
          toneBreakdown: { candid: 1 },
          analyzedEntries: 1,
          summary: 'The writing feels calm and candid.',
        },
        subjectAnalysis: {
          subjectBreakdown: { wellbeing: 1 },
          analyzedEntries: 1,
          summary: 'The entry focuses on wellbeing.',
        },
      });

      const result = await service.getStats(1);

      expect(statsJournalAnalysisService.analyze).toHaveBeenCalledWith(1, [
        { id: 9, content: 'I feel calm today.', date: '2024-02-20', tags: ['calm'] },
      ]);
      // The entries the AI reads leave out those of diaries with AI off
      expect(mockQb.andWhere).toHaveBeenCalledWith('(NOT e.diary_ai_off AND NOT e.diary_ai_ask)');
      expect(result.toneMoodAnalysis).toEqual({
        dominantMood: 'calm',
        dominantTone: 'candid',
        moodBreakdown: { calm: 1 },
        toneBreakdown: { candid: 1 },
        analyzedEntries: 1,
        summary: 'The writing feels calm and candid.',
      });
      expect(result.subjectAnalysis).toEqual({
        subjectBreakdown: { wellbeing: 1 },
        analyzedEntries: 1,
        summary: 'The entry focuses on wellbeing.',
      });
    });

    it('should return empty objects when no data', async () => {
      const mockQb = entryRepository.createQueryBuilder();
      mockQb.getCount.mockResolvedValue(0);
      mockQb.getRawMany.mockResolvedValue([]);

      const result = await service.getStats(1);

      expect(result.totalThoughts).toBe(0);
      expect(result.averageWordsPerEntry).toBe(0);
      expect(result.averageReadingTimeMinutes).toBe(0);
      expect(result.uniqueTagsCount).toBe(0);
      expect(Object.keys(result.thoughtsPerYear)).toHaveLength(0);
      expect(Object.keys(result.thoughtsPerMonth)).toHaveLength(0);
      expect(Object.keys(result.thoughtsPerDay)).toHaveLength(0);
      expect(Object.keys(result.thoughtsPerTag)).toHaveLength(0);
      expect(result.toneMoodAnalysis).toBeNull();
      expect(result.subjectAnalysis).toBeNull();
    });
  });
});
