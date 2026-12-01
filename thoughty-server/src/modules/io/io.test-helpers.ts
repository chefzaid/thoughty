import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IoService } from './io.service';
import { AttachmentsService } from '@/modules/attachments';
import { Entry, Setting, Diary, User } from '@/database/entities';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { noTimeCapsules } from '@/modules/time-capsules/time-capsules.test-helpers';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { sharedDiaryAccessStub } from '@/modules/shared-diaries/shared-diaries.test-helpers';

export const mockEntry = {
  id: 1,
  userId: 1,
  diaryId: 1,
  date: '2024-01-15',
  index: 1,
  tags: ['tag1', 'tag2'],
  content: 'Test entry content',
  visibility: 'private',
};

export const mockDiary = {
  id: 1,
  userId: 1,
  name: 'Test Diary',
  icon: '📓',
  isDefault: true,
};

/**
 * A fresh `IoService` over repository mocks, returned with them. The entry repository hands out one shared query
 * builder that returns `mockEntry` until a spec changes it.
 */
export async function createIoServiceTestBed(flags: Parameters<typeof featureFlagsWith>[0] = {}) {
  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue([mockEntry]),
  };

  const entryRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
    query: jest.fn().mockResolvedValue([]),
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  const settingRepository = {
    find: jest.fn(),
    upsert: jest.fn(),
  };

  const diaryRepository: Record<string, jest.Mock> = {
    findOne: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    // The diaries named in an export of all of them, the writer's own and those shared with them
    query: jest.fn(async (): Promise<unknown> => diaryRepository.find()),
    exists: jest.fn().mockResolvedValue(true),
  };
  // Every diary is the writer's own and none is shared, unless a spec changes it
  const sharedDiaries = {
    ...sharedDiaryAccessStub(),
    readableDiary: jest.fn(async () => diaryRepository.findOne()),
    canWriteIn: jest.fn(async () => Boolean(await diaryRepository.findOne())),
  };

  const userRepository = {
    findOne: jest.fn().mockResolvedValue({ id: 1, username: 'jane' }),
  };

  const attachmentsService = {
    getFileBuffer: jest.fn(),
  };

  const configService = {
    getConfig: jest.fn().mockResolvedValue({ language: 'en' }),
  };

  const module: TestingModule = await Test.createTestingModule({
    providers: [
      IoService,
      { provide: getRepositoryToken(Entry), useValue: entryRepository },
      { provide: getRepositoryToken(Setting), useValue: settingRepository },
      { provide: getRepositoryToken(Diary), useValue: diaryRepository },
      { provide: getRepositoryToken(User), useValue: userRepository },
      // Saving with mentions saves through the entry repository, so specs read what was saved there
      { provide: EntryMentionsService, useValue: { save: (_userId: number, value: unknown) => entryRepository.save(value) } },
      noTimeCapsules(),
      { provide: AttachmentsService, useValue: attachmentsService },
      { provide: ConfigService, useValue: configService },
      { provide: FeatureFlagsService, useValue: featureFlagsWith(flags) },
      { provide: SharedDiaryAccessService, useValue: sharedDiaries },
    ],
  }).compile();

  return {
    service: module.get<IoService>(IoService),
    timeCapsules: module.get(TimeCapsuleService) as unknown as Record<string, jest.Mock>,
    entryRepository,
    settingRepository,
    diaryRepository,
    userRepository,
    attachmentsService,
    configService,
    sharedDiaries,
  };
}
